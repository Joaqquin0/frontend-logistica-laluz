import { useState, useCallback, useMemo } from 'react'
import { env } from '@/core/config/env'
import { AuthContext } from '@/core/auth/authContext'
import { authService } from '@/modules/auth/services/authService'

function readStoredUser() {
  try {
    const raw = localStorage.getItem(env.USER_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(env.TOKEN_STORAGE_KEY))
  const [user, setUser] = useState(readStoredUser)

  const loginSession = useCallback((newToken, userData) => {
    if (!newToken) return
    localStorage.setItem(env.TOKEN_STORAGE_KEY, newToken)
    if (userData) {
      localStorage.setItem(env.USER_STORAGE_KEY, JSON.stringify(userData))
    }
    setToken(newToken)
    setUser(userData ?? null)
  }, [])

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem(env.TOKEN_STORAGE_KEY)) {
        await authService.logout()
      }
    } catch (error) {
      // Si el token ya expiró o fue revocado en el servidor, igual limpiamos la sesión local
      console.error('Error al cerrar sesión en el servidor:', error)
    } finally {
      localStorage.removeItem(env.TOKEN_STORAGE_KEY)
      localStorage.removeItem(env.USER_STORAGE_KEY)
      setToken(null)
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      loginSession,
      logout,
    }),
    [token, user, loginSession, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
