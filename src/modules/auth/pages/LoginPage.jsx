import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/core/auth/authContext'
import { authService } from '@/modules/auth/services/authService'

export function LoginPage() {
  const [email, SetEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { loginSession } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const from = location.state?.from?.pathname || '/panel'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const data = await authService.login({ email: email, password })
      const token =
        data.token ??
        data.access_token ??
        data.data?.access_token ??
        data.data?.token
      const userData = data.user ?? data.usuario ?? data.data?.user ?? { email: email }

      if (!token) {
        setError('La respuesta del servidor no incluyó un token de sesión.')
        return
      }

      loginSession(token, userData)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo iniciar sesión. Verifica tus credenciales.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7F8] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/logo.png"
            alt="Clínica La Luz"
            className="h-14 w-auto object-contain"
          />
          
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold tracking-widest uppercase bg-brand-red/10 text-brand-red">
            <strong> Logistica

            </strong>
          </span>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-neutral-900">Bienvenido</h1>
            <p className="text-sm text-brand-gray">
              Ingrese sus credenciales para acceder
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="username" className="block text-sm font-medium text-neutral-700">
                Usuario
              </label>
              <input
                id="username"
                type="text"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => SetEmail(e.target.value)}
                placeholder="Ingresa tu usuario"
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-neutral-900 placeholder:text-brand-gray/70 focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-sm font-medium text-neutral-700">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm text-neutral-900 placeholder:text-brand-gray/70 focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
