import {
  setAuthToken,
  getAuthToken,
  removeAuthToken,
} from '../utils/localStorage'

export interface User {
  id: string
  name: string
  email: string
  role: 'user' | 'admin'
}

export interface AuthState {
  isAuthenticated: boolean
  user: User | null
  token: string | null
}

export const authStore: AuthState = {
  isAuthenticated: false,
  user: null,
  token: null,
}

export const login = async (email: string, password: string): Promise<void> => {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.message || 'Login failed')
  }

  const data = await response.json()
  const { token, user } = data

  // Store token in localStorage
  setAuthToken(token)

  // Update auth state
  authStore.isAuthenticated = true
  authStore.token = token
  authStore.user = user
}

export const logout = (): void => {
  // Remove token from localStorage
  removeAuthToken()

  // Reset auth state
  authStore.isAuthenticated = false
  authStore.token = null
  authStore.user = null
}

export const checkAuthStatus = async (): Promise<boolean> => {
  const token = getAuthToken()

  if (!token) {
    authStore.isAuthenticated = false
    authStore.token = null
    authStore.user = null
    return false
  }

  try {
    const response = await fetch('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      logout()
      return false
    }

    const data = await response.json()
    authStore.isAuthenticated = true
    authStore.token = token
    authStore.user = data.user
    return true
  } catch (error) {
    logout()
    return false
  }
}

export const initializeAuth = async (): Promise<void> => {
  await checkAuthStatus()
}