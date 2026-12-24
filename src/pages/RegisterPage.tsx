import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const registerSchema = z.object({
  email: z.string().email({ message: 'Enter a valid email address' }),
  password: z.string().min(8, { message: 'Password must be at least 8 characters' }),
  confirmPassword: z.string(),
}).refine((values) => values.password === values.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

type RegisterFormValues = z.infer<typeof registerSchema>

export const RegisterPage = () => {
  const { register: createAccount } = useAuth()
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { isSubmitting, errors } } = useForm<RegisterFormValues>()

  const onSubmit = async (values: RegisterFormValues) => {
    setError('')
    const parsed = registerSchema.safeParse(values)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check the information entered')
      return
    }
    try {
      await createAccount(parsed.data.email, parsed.data.password)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Registration failed')
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <section className="w-full max-w-md space-y-6 rounded-lg bg-white p-8 shadow">
        <h1 className="text-center text-2xl font-bold text-gray-900">Create account</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <label className="block text-sm font-medium text-gray-700">Email address
            <input type="email" autoComplete="email" required {...register('email')} className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-gray-700">Password
            <input type="password" autoComplete="new-password" required {...register('password')} className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-gray-700">Confirm password
            <input type="password" autoComplete="new-password" required {...register('confirmPassword')} className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button disabled={isSubmitting} className="w-full rounded bg-blue-800 px-4 py-2 font-medium text-white disabled:opacity-50">
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="text-center text-sm text-gray-600">Already registered? <Link to="/login" className="text-blue-800 underline">Sign in</Link></p>
      </section>
    </main>
  )
}
