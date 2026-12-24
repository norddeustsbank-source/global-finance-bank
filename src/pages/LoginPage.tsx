import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const loginSchema = z.object({
  email: z.string().email({ message: 'Enter a valid email address' }),
  password: z.string().min(8, { message: 'Password must be at least 8 characters' }),
})

type LoginFormValues = z.infer<typeof loginSchema>

export const LoginPage = () => {
  const { login } = useAuth()
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<LoginFormValues>()

  const onSubmit = async (values: LoginFormValues) => {
    setError('')
    try {
      await login(values.email, values.password)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed')
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <section className="w-full max-w-md space-y-6 rounded-lg bg-white p-8 shadow">
        <h1 className="text-center text-2xl font-bold text-gray-900">Sign in</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <label className="block text-sm font-medium text-gray-700">Email address
            <input type="email" autoComplete="email" required {...register('email')} className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-gray-700">Password
            <input type="password" autoComplete="current-password" required {...register('password')} className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button disabled={isSubmitting} className="w-full rounded bg-blue-800 px-4 py-2 font-medium text-white disabled:opacity-50">
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="text-center text-sm text-gray-600">Need an account? <Link to="/register" className="text-blue-800 underline">Create one</Link></p>
      </section>
    </main>
  )
}
