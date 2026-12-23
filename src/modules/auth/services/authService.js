import httpClient from '@/core/api/httpClient'

export const authService = {
  async login(credentials) {
    const { data } = await httpClient.post('/auth/login', credentials)
    return data
  },

  async logout() {
    const { data } = await httpClient.post('/admin/auth/logout')
    return data
  },

  async me() {
    const { data } = await httpClient.get('/admin/auth/me')
    return data
  },
}
