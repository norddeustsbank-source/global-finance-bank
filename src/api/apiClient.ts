import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'

import { authStore } from '../store/authStore'

const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
})

// Request interceptor to attach auth token
apiClient.interceptors.request.use(
  (config: AxiosRequestConfig): AxiosRequestConfig => {
    const token = authStore.token
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response: AxiosResponse): AxiosResponse => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // Auto logout on 401
      authStore.logout()
    }
    return Promise.reject(error)
  }
)

export default apiClient
export type { AxiosInstance, AxiosRequestConfig, AxiosResponse }