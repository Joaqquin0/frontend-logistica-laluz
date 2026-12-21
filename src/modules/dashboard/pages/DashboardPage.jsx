import { useEffect, useState } from 'react'
import { dashboardService } from '@/modules/dashboard/services/dashboardService'
import { SkeletonCard } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'

export function DashboardPage() {
  const [empresas, setEmpresas] = useState([])
  const [cotizacionesTotal, setCotizacionesTotal] = useState('—')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const showSkeleton = useDelayedLoading(loading) && !error

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      setLoading(true)
      setError('')

      const [empRes, cotRes] = await Promise.allSettled([
        dashboardService.getEmpresasResumen(),
        dashboardService.getCotizacionesResumen(),
      ])

      if (!active) return

      if (empRes.status === 'fulfilled') {
        const list = empRes.value?.data?.empresas ?? empRes.value?.empresas ?? []
        setEmpresas(Array.isArray(list) ? list : [])
      }

      if (cotRes.status === 'fulfilled') {
        const total =
          cotRes.value?.total ??
          cotRes.value?.data?.total ??
          cotRes.value?.meta?.total ??
          (Array.isArray(cotRes.value?.data) ? cotRes.value.data.length : null)
        if (total !== null && total !== undefined) {
          setCotizacionesTotal(String(total))
        }
      }

      if (empRes.status === 'rejected' && cotRes.status === 'rejected') {
        setError(empRes.reason?.message || 'No se pudieron cargar los indicadores.')
      }

      setLoading(false)
    }

    loadDashboard()
    return () => {
      active = false
    }
  }, [])

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Panel de Logística</h1>
        <p className="text-sm text-brand-gray">Resumen general de operaciones e inventario.</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
          {error}
        </div>
      )}

      {showSkeleton ? (
        <SkeletonCard count={3} variant="kpi" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in">
          <div className="bg-white p-5 rounded-xl border border-neutral-200 border-t-4 border-t-brand-red shadow-xs">
            <p className="text-xs font-semibold text-brand-gray uppercase tracking-wide">
              Empresas con requerimientos
            </p>
            <p className="mt-2 text-2xl font-bold text-neutral-900">{empresas.length}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-neutral-200 border-t-4 border-t-brand-gray shadow-xs">
            <p className="text-xs font-semibold text-brand-gray uppercase tracking-wide">
              Cotizaciones
            </p>
            <p className="mt-2 text-2xl font-bold text-neutral-900">{cotizacionesTotal}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-neutral-200 border-t-4 border-t-brand-red shadow-xs">
            <p className="text-xs font-semibold text-brand-gray uppercase tracking-wide">
              Traslados / Ingresos
            </p>
            <p className="mt-2 text-2xl font-bold text-neutral-900">—</p>
          </div>
        </div>
      )}
    </section>
  )
}
