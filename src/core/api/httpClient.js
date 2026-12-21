import axios from 'axios'
import { env } from '@/core/config/env'

const httpClient = axios.create({
  baseURL: env.API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

httpClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(env.TOKEN_STORAGE_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    if (import.meta.env.DEV) {
      const safeData =
        config.data && typeof config.data === 'object' && 'password' in config.data
          ? { ...config.data, password: '***' }
          : config.data

      console.log(
        `[API Request] ${config.method?.toUpperCase()} ${config.baseURL || ''}${config.url}`,
        { params: config.params, data: safeData },
      )
    }

    return config
  },
  (error) => Promise.reject(error),
)

httpClient.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log(
        `[API Response] ${response.status} ${response.config.method?.toUpperCase()} ${response.config.url}`,
        response.data,
      )
    }
    return response
  },
  (error) => {
    if (import.meta.env.DEV) {
      console.error(
        `[API Error] ${error.response?.status ?? 'NETWORK'} ${error.config?.method?.toUpperCase()} ${error.config?.url}`,
        error.response?.data ?? error.message,
      )
    }

    if (error.response?.status === 401) {
      localStorage.removeItem(env.TOKEN_STORAGE_KEY)
      localStorage.removeItem(env.USER_STORAGE_KEY)
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)

export default httpClient
