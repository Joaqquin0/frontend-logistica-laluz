import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '@/core/auth/ProtectedRoute'
import { MainLayout } from '@/shared/layouts/MainLayout'
import { LoginPage } from '@/modules/auth/pages/LoginPage'
import { DashboardPage } from '@/modules/dashboard/pages/DashboardPage'
import { ComprasPage } from '@/modules/compras/pages/ComprasPage'
import { CotizacionDetallePage } from '@/modules/compras/pages/CotizacionDetallePage'
import { MovimientosPage } from '@/modules/movimientos/pages/MovimientosPage'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/panel" element={<DashboardPage />} />
          <Route
            path="/requerimientos"
            element={<ComprasPage key="requerimientos" section="requerimientos" />}
          />
          <Route
            path="/cotizaciones"
            element={<ComprasPage key="cotizaciones" section="cotizaciones" />}
          />
          <Route path="/cotizaciones/:id" element={<CotizacionDetallePage />} />
          <Route
            path="/consolidado"
            element={<ComprasPage key="consolidado" section="consolidado" />}
          />
          <Route
            path="/proveedores"
            element={<ComprasPage key="proveedores" section="proveedores" />}
          />
          <Route path="/compras" element={<Navigate to="/requerimientos" replace />} />
          <Route path="/movimientos" element={<MovimientosPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/panel" replace />} />
    </Routes>
  )
}
