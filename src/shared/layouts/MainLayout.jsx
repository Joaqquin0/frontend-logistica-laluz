import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/core/auth/authContext'

const navItems = [
  { to: '/panel', label: 'Panel' },
  { to: '/requerimientos', label: 'Requerimientos' },
  { to: '/cotizaciones', label: 'Cotizaciones' },
  { to: '/consolidado', label: 'Consolidado' },
  { to: '/proveedores', label: 'Proveedores' },
  { to: '/movimientos', label: 'Movimientos' },
]

export function MainLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  const displayName =
    user?.nombre || user?.name || user?.email || user?.usuario || user?.username || 'Usuario'

  async function handleLogout() {
    setLoggingOut(true)
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen flex bg-[#F7F7F8] text-neutral-900">
      <aside className="w-64 bg-white border-r border-neutral-200 flex flex-col shrink-0">
        <div className="h-16 px-5 flex items-center justify-between border-b border-neutral-200">
          <img
            src="/logo.png"
            alt="Clínica La Luz"
            className="h-9 w-auto object-contain"
          />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-red bg-brand-red/10 px-2 py-0.5 rounded">
            Logística
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `block px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-red text-white shadow-xs'
                    : 'text-neutral-600 hover:bg-brand-red/8 hover:text-brand-red'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-neutral-200 space-y-3">
          <div className="px-2">
            <p className="text-xs text-brand-gray">Sesión activa</p>
            <p className="text-sm font-semibold text-neutral-800 truncate" title={displayName}>
              {displayName}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full px-3.5 py-2 rounded-lg text-sm font-medium border border-neutral-200 text-neutral-700 hover:border-brand-red hover:bg-brand-red hover:text-white disabled:opacity-50 transition-colors cursor-pointer text-left"
          >
            {loggingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-neutral-200 px-6 flex items-center justify-between">
          <span className="text-sm font-medium text-brand-gray">
            Gestión Logística — Clínica La Luz
          </span>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
