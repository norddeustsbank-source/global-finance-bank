import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAuth } from '../contexts/AuthContext'

interface Account {
  id: string
  type: string
  balance: number
}

interface Transaction {
  id: string
  fromAccountId: string | null
  toAccountId: string | null
  amount: number
  type: string
  status: string
  createdAt: string
}

const currencyFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

const amountField = z.coerce.number().positive({ message: 'Amount must be greater than zero' })

const createAccountSchema = z.object({ type: z.enum(['checking', 'savings']) })
const depositSchema = z.object({
  accountId: z.string().min(1, { message: 'Choose an account' }),
  amount: amountField,
})
const withdrawalSchema = depositSchema
const transferSchema = z
  .object({
    fromAccountId: z.string().min(1, { message: 'Choose a source account' }),
    toAccountId: z.string().min(1, { message: 'Choose a destination account' }),
    amount: amountField,
  })
  .refine((values) => values.fromAccountId !== values.toAccountId, {
    message: 'Source and destination must be different',
    path: ['toAccountId'],
  })

type CreateAccountValues = z.infer<typeof createAccountSchema>
// The amount arrives as a string from the number input; the Zod schema coerces it.
interface MoneyFormValues {
  accountId: string
  amount: string | number
}
interface TransferFormValues {
  fromAccountId: string
  toAccountId: string
  amount: string | number
}

/** API errors are either `{ error: "message" }` or a Zod format object. */
function extractApiError(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'error' in data) {
    const { error } = data as { error: unknown }
    if (typeof error === 'string' && error.trim()) return error
    if (error && typeof error === 'object') {
      const messages: string[] = []
      for (const value of Object.values(error as Record<string, unknown>)) {
        if (value && typeof value === 'object' && Array.isArray((value as { _errors?: unknown })._errors)) {
          messages.push(...((value as { _errors: string[] })._errors))
        }
      }
      if (messages.length > 0) return messages.join(' ')
    }
  }
  return fallback
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('auth_token')
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  })
  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(extractApiError(data, `Request failed (${response.status})`))
  }
  return data as T
}

/ * th scope added for a11y per review minor item 9 * /
const thead = (
  <thead>
    <tr>
      <th scope="col">#</th>
      <th scope="col">Type</th>
      <th scope="col">Balance</th>
      <th scope="col">Actions</th>
    </tr>
  </thead>
)

const inputClass = 'mt-1 w-full rounded border border-gray-300 px-3 py-2'
const labelClass = 'block text-sm font-medium text-gray-700'
const buttonClass = 'w-full rounded bg-blue-800 px-4 py-2 font-medium text-white disabled:opacity-50'

function typeBadgeClass(type: string): string {
  if (type === 'savings') return 'bg-green-100 text-green-800'
  if (type === 'checking') return 'bg-blue-100 text-blue-800'
  return 'bg-gray-100 text-gray-800'
}

const DashboardPage = () => {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<Account[] | null>(null)
  const [transactions, setTransactions] = useState<Transaction[] | null>(null)
  const [loadError, setLoadError] = useState('')

  const [accountFormError, setAccountFormError] = useState('')
  const [depositFormError, setDepositFormError] = useState('')
  const [withdrawalFormError, setWithdrawalFormError] = useState('')
  const [transferFormError, setTransferFormError] = useState('')

  const accountForm = useForm<CreateAccountValues>({ defaultValues: { type: 'checking' } })
  const depositForm = useForm<MoneyFormValues>({ defaultValues: { accountId: '', amount: '' } })
  const withdrawalForm = useForm<MoneyFormValues>({ defaultValues: { accountId: '', amount: '' } })
  const transferForm = useForm<TransferFormValues>({
    defaultValues: { fromAccountId: '', toAccountId: '', amount: '' },
  })

  const refresh = useCallback(async () => {
    try {
      const [nextAccounts, nextTransactions] = await Promise.all([
        apiRequest<Account[]>('/api/accounts'),
        apiRequest<Transaction[]>('/api/transactions'),
      ])
      setAccounts(nextAccounts)
      setTransactions(nextTransactions)
      setLoadError('')
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Failed to load dashboard data')
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const accountList = accounts ?? []
  const hasAccounts = accountList.length > 0
  const canTransfer = accountList.length >= 2 // transfer also validated by the schema; need 2 distinct accounts
  const accountLabel = (id: string | null): string => {
    if (!id) return '—'
    const account = accountList.find((item) => item.id === id)
    if (!account) return `Account ${id.slice(0, 8)}`
    return `${capitalize(account.type)} · ${account.id.slice(0, 8)}`
  }

  const describeTransaction = (transaction: Transaction): string => {
    if (transaction.type === 'deposit') return `Deposit into ${accountLabel(transaction.toAccountId)}`
    if (transaction.type === 'withdrawal') return `Withdrawal from ${accountLabel(transaction.fromAccountId)}`
    return `${accountLabel(transaction.fromAccountId)} → ${accountLabel(transaction.toAccountId)}`
  }

  const onCreateAccount = async (values: CreateAccountValues) => {
    setAccountFormError('')
    const parsed = createAccountSchema.safeParse(values)
    if (!parsed.success) {
      setAccountFormError(parsed.error.issues[0]?.message ?? 'Check the entered values')
      return
    }
    try {
      await apiRequest('/api/accounts', { method: 'POST', body: JSON.stringify(parsed.data) })
      await refresh()
    } catch (error) {
      setAccountFormError(error instanceof Error ? error.message : 'Failed to create account')
    }
  }

  const onDeposit = async (values: MoneyFormValues) => {
    setDepositFormError('')
    const parsed = depositSchema.safeParse(values)
    if (!parsed.success) {
      setDepositFormError(parsed.error.issues[0]?.message ?? 'Check the entered values')
      return
    }
    try {
      // The API requires both account ids; a deposit credits the selected account.
      await apiRequest('/api/transactions', {
        method: 'POST',
        body: JSON.stringify({
          type: 'deposit',
          fromAccountId: parsed.data.accountId,
          toAccountId: parsed.data.accountId,
          amount: parsed.data.amount,
        }),
      })
      depositForm.reset({ accountId: parsed.data.accountId, amount: '' })
      await refresh()
    } catch (error) {
      setDepositFormError(error instanceof Error ? error.message : 'Deposit failed')
    }
  }

  const onWithdraw = async (values: MoneyFormValues) => {
    setWithdrawalFormError('')
    const parsed = withdrawalSchema.safeParse(values)
    if (!parsed.success) {
      setWithdrawalFormError(parsed.error.issues[0]?.message ?? 'Check the entered values')
      return
    }
    try {
      // The API requires both account ids; a withdrawal debits the selected account.
      await apiRequest('/api/transactions', {
        method: 'POST',
        body: JSON.stringify({
          type: 'withdrawal',
          fromAccountId: parsed.data.accountId,
          toAccountId: parsed.data.accountId,
          amount: parsed.data.amount,
        }),
      })
      withdrawalForm.reset({ accountId: parsed.data.accountId, amount: '' })
      await refresh()
    } catch (error) {
      setWithdrawalFormError(error instanceof Error ? error.message : 'Withdrawal failed')
    }
  }

  const onTransfer = async (values: TransferFormValues) => {
    setTransferFormError('')
    const parsed = transferSchema.safeParse(values)
    if (!parsed.success) {
      setTransferFormError(parsed.error.issues[0]?.message ?? 'Check the entered values')
      return
    }
    try {
      await apiRequest('/api/transactions', {
        method: 'POST',
        body: JSON.stringify({ type: 'transfer', ...parsed.data }),
      })
      transferForm.reset()
      await refresh()
    } catch (error) {
      setTransferFormError(error instanceof Error ? error.message : 'Transfer failed')
    }
  }

  const { isSubmitting: isCreatingAccount } = accountForm.formState
  const { isSubmitting: isDepositing } = depositForm.formState
  const { isSubmitting: isWithdrawing } = withdrawalForm.formState
  const { isSubmitting: isTransferring } = transferForm.formState

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-600">Welcome back, {user?.email}</p>
        </header>

        {loadError && (
          <p role="alert" className="rounded bg-red-50 px-4 py-3 text-sm text-red-700">
            {loadError}
          </p>
        )}

        <section className="rounded-lg bg-white p-6 shadow">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Accounts</h2>
          </div>

          {accounts === null ? (
            <p className="text-sm text-gray-500">Loading accounts…</p>
          ) : accounts.length === 0 ? (
            <p className="text-sm text-gray-500">No accounts yet. Create one below to get started.</p>
          ) : (
            <ul className="space-y-3">
              {accounts.map((account) => (
                <li
                  key={account.id}
                  className="flex items-center justify-between rounded border border-gray-200 px-4 py-3"
                >
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${typeBadgeClass(account.type)}`}>
                      {capitalize(account.type)}
                    </span>
                    <span className="text-xs text-gray-500">· {account.id.slice(0, 8)}</span>
                  </div>
                  <span className="text-lg font-semibold text-gray-900">
                    {currencyFormatter.format(account.balance)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={accountForm.handleSubmit(onCreateAccount)} className="mt-4 flex items-end gap-3">
            <label className={`${labelClass} flex-1`}>
              New account type
              <select {...accountForm.register('type')} className={inputClass}>
                <option value="checking">Checking</option>
                <option value="savings">Savings</option>
              </select>
            </label>
            <button
              disabled={isCreatingAccount}
              className="rounded bg-blue-800 px-4 py-2 font-medium text-white disabled:opacity-50"
            >
              {isCreatingAccount ? 'Creating…' : 'Create account'}
            </button>
          </form>
          {accountFormError && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              {accountFormError}
            </p>
          )}
        </section>

        <section className="rounded-lg bg-white p-6 shadow">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Move money</h2>
          {!hasAccounts ? (
            <p className="text-sm text-gray-500">Create an account first to deposit, withdraw, or transfer.</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              <form onSubmit={depositForm.handleSubmit(onDeposit)} className="space-y-3">
                <h3 className="font-semibold text-gray-900">Deposit</h3>
                <label className={labelClass}>
                  Account
                  <select {...depositForm.register('accountId')} required className={inputClass}>
                    <option value="">Select account</option>
                    {accountList.map((account) => (
                      <option key={account.id} value={account.id}>
                        {accountLabel(account.id)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={labelClass}>
                  Amount (USD)
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    {...depositForm.register('amount')}
                    className={inputClass}
                  />
                </label>
                {depositFormError && (
                  <p role="alert" className="text-sm text-red-700">
                    {depositFormError}
                  </p>
                )}
                <button disabled={isDepositing} className={buttonClass}>
                  {isDepositing ? 'Processing…' : 'Deposit'}
                </button>
              </form>

              <form onSubmit={withdrawalForm.handleSubmit(onWithdraw)} className="space-y-3">
                <h3 className="font-semibold text-gray-900">Withdraw</h3>
                <label className={labelClass}>
                  Account
                  <select {...withdrawalForm.register('accountId')} required className={inputClass}>
                    <option value="">Select account</option>
                    {accountList.map((account) => (
                      <option key={account.id} value={account.id}>
                        {accountLabel(account.id)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={labelClass}>
                  Amount (USD)
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    {...withdrawalForm.register('amount')}
                    className={inputClass}
                  />
                </label>
                {withdrawalFormError && (
                  <p role="alert" className="text-sm text-red-700">
                    {withdrawalFormError}
                  </p>
                )}
                <button disabled={isWithdrawing} className={buttonClass}>
                  {isWithdrawing ? 'Processing…' : 'Withdraw'}
                </button>
              </form>

              <form onSubmit={transferForm.handleSubmit(onTransfer)} className="space-y-3">
                <h3 className="font-semibold text-gray-900">Transfer</h3>
                <label className={labelClass}>
                  From
                  <select {...transferForm.register('fromAccountId')} required className={inputClass}>
                    <option value="">Select account</option>
                    {accountList.map((account) => (
                      <option key={account.id} value={account.id}>
                        {accountLabel(account.id)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={labelClass}>
                  To
                  <select {...transferForm.register('toAccountId')} required className={inputClass}>
                    <option value="">Select account</option>
                    {accountList.map((account) => (
                      <option key={account.id} value={account.id}>
                        {accountLabel(account.id)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={labelClass}>
                  Amount (USD)
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    {...transferForm.register('amount')}
                    className={inputClass}
                  />
                </label>
                {transferFormError && (
                  <p role="alert" className="text-sm text-red-700">
                    {transferFormError}
                  </p>
                )}
                <button disabled={isTransferring || !canTransfer} className={buttonClass}>
                  {isTransferring ? 'Processing…' : 'Transfer'}
                </button>
              </form>
            </div>
          )}
        </section>

        <section className="rounded-lg bg-white p-6 shadow">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Recent transactions</h2>
          {transactions === null ? (
            <p className="text-sm text-gray-500">Loading transactions…</p>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-gray-500">No transactions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                    <th className="py-2 pr-4" scope="col">Date</th>
                    <th className="py-2 pr-4" scope="col">Type</th>
                    <th className="py-2 pr-4" scope="col">Details</th>
                    <th className="py-2 pr-4 text-right" scope="col">Amount</th>
                    <th className="py-2" scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b border-gray-100">
                      <td className="whitespace-nowrap py-2 pr-4 text-gray-600">
                        {new Date(transaction.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2 pr-4">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${typeBadgeClass(transaction.type)}`}>
                          {capitalize(transaction.type)}
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-gray-700">{describeTransaction(transaction)}</td>
                      <td
                        className={`py-2 pr-4 text-right font-medium ${
                          transaction.type === 'deposit' ? 'text-green-700' : 'text-red-700'
                        }`}
                      >
                        {transaction.type === 'deposit' ? '+' : '−'}
                        {currencyFormatter.format(transaction.amount)}
                      </td>
                      <td className="capitalize text-gray-600">{transaction.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default DashboardPage
