import { useEffect, useMemo, useState } from 'react'
import { dashboardService } from '@/modules/dashboard/services/dashboardService'
import { EmpresasBreakdownCard } from '@/modules/dashboard/components/EmpresasBreakdownCard'
import { CotizacionesResumenCard } from '@/modules/dashboard/components/CotizacionesResumenCard'
import { SkeletonCard } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'
import { extractList, getCurrentMonthRange } from '@/shared/utils/hisTable'

function extractEmpresas(res) {
  if (Array.isArray(res?.data?.empresas)) return res.data.empresas
  if (Array.isArray(res?.empresas)) return res.empresas
  if (Array.isArray(res?.data)) return res.data
  if (Array.isArray(res)) return res
  return []
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SkeletonCard count={1} variant="kpi" />
        <SkeletonCard count={1} variant="kpi" />
        <SkeletonCard count={1} variant="kpi" />
        <SkeletonCard count={1} variant="kpi" />
      </div>
      <SkeletonCard count={1} lines={5} />
      <SkeletonCard count={1} lines={4} />
    </div>
  )
}

export function DashboardPage() {
  const [defaultRange] = useState(getCurrentMonthRange)
  const [desde, setDesde] = useState(defaultRange.desde)
  const [hasta, setHasta] = useState(defaultRange.hasta)
  const [reloadKey, setReloadKey] = useState(0)

  const [empresas, setEmpresas] = useState([])
  const [cotizacionesRecientes, setCotizacionesRecientes] = useState([])
  const [cotizacionesTotal, setCotizacionesTotal] = useState(null)
  const [cotizacionesPorEstado, setCotizacionesPorEstado] = useState(null)

  const [errors, setErrors] = useState({
    global: '',
    empresas: '',
    cotizaciones: '',
  })
  const [loading, setLoading] = useState(true)
  const showSkeleton = useDelayedLoading(loading, { delayMs: 100, minDurationMs: 300 }) && !errors.global

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      const dateParams = {}
      if (desde) dateParams.desde = desde
      if (hasta) dateParams.hasta = hasta

      const [empRes, cotRes, cotEstadosRes] = await Promise.allSettled([
        dashboardService.getEmpresasResumen(dateParams),
        dashboardService.getCotizacionesResumen({ per_page: 5 }),
        dashboardService.getCotizacionesPorEstado(),
      ])

      if (!active) return

      const nextErrors = {
        global: '',
        empresas: '',
        cotizaciones: '',
      }

      if (empRes.status === 'fulfilled') {
        const list = extractEmpresas(empRes.value)
        setEmpresas(list)
      } else {
        setEmpresas([])
        nextErrors.empresas = empRes.reason?.message || 'No se pudo cargar el desglose por empresa.'
      }

      if (cotRes.status === 'fulfilled') {
        setCotizacionesRecientes(extractList(cotRes.value).slice(0, 5))
        setCotizacionesTotal(dashboardService.extractTotal(cotRes.value))
      } else {
        setCotizacionesRecientes([])
        setCotizacionesTotal(null)
        nextErrors.cotizaciones =
          cotRes.reason?.message || 'No se pudo cargar el resumen de cotizaciones.'
      }

      if (cotEstadosRes.status === 'fulfilled') {
        setCotizacionesPorEstado(cotEstadosRes.value)
      } else {
        setCotizacionesPorEstado(null)
      }

      if (
        empRes.status === 'rejected' &&
        cotRes.status === 'rejected' &&
        cotEstadosRes.status === 'rejected'
      ) {
        nextErrors.global = empRes.reason?.message || 'No se pudieron cargar los indicadores.'
      }

      setErrors(nextErrors)
      setLoading(false)
    }

    loadDashboard()
    return () => {
      active = false
    }
  }, [desde, hasta, reloadKey])

  const reqTotals = useMemo(() => {
    if (empresas.length === 0) {
      return { total: null, sinAutorizar: null, autorizados: null }
    }
    const normalized = empresas.map(dashboardService.normalizeEmpresaRow)
    return {
      total: normalized.reduce((sum, item) => sum + item.total, 0),
      sinAutorizar: normalized.reduce((sum, item) => sum + item.sinAutorizar, 0),
      autorizados: normalized.reduce((sum, item) => sum + item.autorizados, 0),
    }
  }, [empresas])

  function handleDateChange(setter, value) {
    setLoading(true)
    setErrors({ global: '', empresas: '', cotizaciones: '' })
    setter(value)
  }

  function handleRefresh() {
    setLoading(true)
    setErrors({ global: '', empresas: '', cotizaciones: '' })
    setReloadKey((k) => k + 1)
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Panel de Logística</h1>
          <p className="text-sm text-brand-gray">Resumen general de requerimientos y cotizaciones.</p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="dash-desde" className="block text-[11px] font-semibold text-brand-gray mb-1">
              Desde
            </label>
            <input
              id="dash-desde"
              type="date"
              value={desde}
              max={hasta || undefined}
              onChange={(e) => handleDateChange(setDesde, e.target.value)}
              className="h-9 px-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
            />
          </div>
          <div>
            <label htmlFor="dash-hasta" className="block text-[11px] font-semibold text-brand-gray mb-1">
              Hasta
            </label>
            <input
              id="dash-hasta"
              type="date"
              value={hasta}
              min={desde || undefined}
              onChange={(e) => handleDateChange(setHasta, e.target.value)}
              className="h-9 px-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
            />
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="h-9 px-4 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60 transition-colors cursor-pointer"
          >
            Actualizar
          </button>
        </div>
      </div>

      {errors.global && (
        <div className="p-4 rounded-xl bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
          {errors.global}
        </div>
      )}

      {showSkeleton ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-neutral-200 border-t-4 border-t-brand-red shadow-xs">
              <p className="text-xs font-semibold text-brand-gray uppercase tracking-wide">
                Empresas con requerimientos
              </p>
              <p className="mt-2 text-2xl font-bold text-neutral-900 tabular-nums">{empresas.length}</p>
              <p className="mt-1 text-xs text-brand-gray">Con actividad en el rango</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-neutral-200 border-t-4 border-t-emerald-500 shadow-xs">
              <p className="text-xs font-semibold text-brand-gray uppercase tracking-wide">
                Requerimientos totales
              </p>
              <p className="mt-2 text-2xl font-bold text-neutral-900 tabular-nums">
                {reqTotals.total === null ? '—' : reqTotals.total}
              </p>
              <p className="mt-1 text-xs text-brand-gray tabular-nums">
                {reqTotals.sinAutorizar !== null && reqTotals.autorizados !== null
                  ? `S: ${reqTotals.sinAutorizar} · A: ${reqTotals.autorizados}`
                  : 'Según periodo seleccionado'}
              </p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-neutral-200 border-t-4 border-t-amber-400 shadow-xs">
              <p className="text-xs font-semibold text-brand-gray uppercase tracking-wide">
                Cotizaciones
              </p>
              <p className="mt-2 text-2xl font-bold text-neutral-900 tabular-nums">
                {cotizacionesTotal === null ? '—' : cotizacionesTotal}
              </p>
              <p className="mt-1 text-xs text-brand-gray tabular-nums">
                {cotizacionesPorEstado
                  ? `En cot.: ${cotizacionesPorEstado.en_cotizacion ?? 0} · Adj.: ${cotizacionesPorEstado.adjudicada ?? 0}`
                  : 'Total registradas'}
              </p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-neutral-200 border-t-4 border-t-brand-gray shadow-xs">
              <p className="text-xs font-semibold text-brand-gray uppercase tracking-wide">
                Traslados / Ingresos
              </p>
              <p className="mt-2 text-2xl font-bold text-neutral-900">—</p>
              <p className="mt-1 text-xs text-brand-gray">Pendiente de endpoints</p>
            </div>
          </div>

          <EmpresasBreakdownCard empresas={empresas} error={errors.empresas} />

          <CotizacionesResumenCard
            recientes={cotizacionesRecientes}
            porEstado={cotizacionesPorEstado}
            total={cotizacionesTotal}
            error={errors.cotizaciones}
          />
        </div>
      )}
    </section>
  )
}
