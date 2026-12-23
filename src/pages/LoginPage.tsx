import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '../api/apiClient'
import { authStore } from '../store/authStore'
import { LucideIcon } from 'lucide-react'
import { Loader2, XCircle, CheckCircle, AlertCircle } from 'lucide-react'

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email format' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
})

type LoginFormValues = z.infer<typeof loginSchema>

interface LoadingState {
  isSubmitting: boolean
  isLoading: boolean
}

export const LoginPage: React.FC = () => {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState<boolean>(false)
  const [loading, setLoading] = useState<LoadingState>({ isSubmitting: false, isLoading: false })
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors: formErrors },
  } = useForm<LoginFormValues>()

  const isLoading = loading.isSubmitting || loading.isLoading

  const onSubmit = async (data: LoginFormValues) => {
    setLoading({ isSubmitting: true, isLoading: true })
    setErrors({})

    try {
      const result = await apiClient.post('/auth/login', data)
      authStore.login(data.email, data.password).catch((err) => {
        throw err
      })
      setSuccess(true)
      navigate('/dashboard')
    } catch (err: any) {
      setErrors({
        email: err.response?.data?.message || err.message || 'Login failed',
        password: err.response?.data?.message || err.message || 'Login failed',
      })
    } finally {
      setLoading({ isSubmitting: false, isLoading: false })
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-6 bg-white rounded-lg shadow dark:bg-gray-800 p-8">
        <div className="text-center">
          <img src="/global-finance-bank-logo.svg" alt="Global Finance Bank logo" className="h-12 w-auto mx-auto bg-white rounded-md px-2 py-1" />
          <h2 className="mt-6 text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100 center-text">
            Sign in
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Sign in to your account
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div>
            <label htmlFor="email" className="block mb-2 font-medium text-sm text-gray-700 dark:text-gray-300">
              Email address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              ref={register({ required: 'Email required' } as any)}
              className={`w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-gray-100 ${errors.email ? 'border-red-500' : ''}` as any}
              defaultValue={watch('email')}
              disabled={isLoading}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block mb-2 font-medium text-sm text-gray-700 dark:text-gray-300">
              Password
            </label>
            <input
              id="password"
              type="password"
              name="password"
              ref={register({ minLength: 6 } as any)}
              className={`w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-gray-100 ${errors.password ? 'border-red-500' : ''}` as any}
              defaultValue={watch('password')}
              disabled={isLoading}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.password}</p>
            )}
          </div>

          {isLoading && (
            <div className="mt-4 flex justify-center">
              <div className="spinner inline-block mr-2 h-5 w-5 animate-spin text-primary-600 dark:text-primary-400">
                <Loader2 size={20} />
              </div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Signing in...</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-lg font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isLoading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        {success && (
          <div className="mt-6 text-center">
            <CheckCircle className="w-6 h-6 text-green-500 mx-auto mb-2" />
            <p className="text-sm text-green-600 dark:text-green-400">Signed in successfully!</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default LoginPage