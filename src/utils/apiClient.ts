import axios, { AxiosInstance, AxiosResponse } from 'axios'

// Types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
}

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000',
  timeout: 10000,
  withCredentials: true, // Send cookies/auth headers
})

// Request interceptor - add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - handle auth errors
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token might be expired - clear auth state
      localStorage.removeItem('auth_token')
      // Could dispatch auth logout action here
    }
    return Promise.reject(error)
  }
)

// API methods
export const api = {
  get: <T>(endpoint: string): Promise<ApiResponse<T>> =>
    apiClient.get(endpoint).then((res) => res.data),

  post: <T, D = any>(endpoint: string, data: D): Promise<ApiResponse<T>> =>
    apiClient.post(endpoint, data).then((res) => res.data),

  put: <T, D = any>(endpoint: string, data: D): Promise<ApiResponse<T>> =>
    apiClient.put(endpoint, data).then((res) => res.data),

  delete: <T>(endpoint: string): Promise<ApiResponse<T>> =>
    apiClient.delete(endpoint).then((res) => res.data),
}

export default apiClient