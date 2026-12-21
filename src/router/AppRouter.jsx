import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '@/core/auth/ProtectedRoute'
import { MainLayout } from '@/shared/layouts/MainLayout'
import { LoginPage } from '@/modules/auth/pages/LoginPage'
import { DashboardPage } from '@/modules/dashboard/pages/DashboardPage'
import { RequerimientosPage } from '@/modules/requerimientos/pages/RequerimientosPage'
import { CotizacionesPage } from '@/modules/cotizaciones/pages/CotizacionesPage'
import { CotizacionDetallePage } from '@/modules/cotizaciones/pages/CotizacionDetallePage'
import { ConsolidadoPage } from '@/modules/consolidado/pages/ConsolidadoPage'
import { ProveedoresPage } from '@/modules/proveedores/pages/ProveedoresPage'
import { MovimientosPage } from '@/modules/movimientos/pages/MovimientosPage'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/panel" element={<DashboardPage />} />
          <Route path="/requerimientos" element={<RequerimientosPage />} />
          <Route path="/cotizaciones" element={<CotizacionesPage />} />
          <Route path="/cotizaciones/:id" element={<CotizacionDetallePage />} />
          <Route path="/consolidado" element={<ConsolidadoPage />} />
          <Route path="/proveedores" element={<ProveedoresPage />} />
          <Route path="/movimientos" element={<MovimientosPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/panel" replace />} />
    </Routes>
  )
}
