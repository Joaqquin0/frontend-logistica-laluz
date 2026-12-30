import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboardService } from '@/modules/dashboard/services/dashboardService'
import { EmpresasBreakdownCard } from '@/modules/dashboard/components/EmpresasBreakdownCard'
import { CotizacionesUnificadasCard } from '@/modules/dashboard/components/CotizacionesUnificadasCard'
import { SkeletonCard } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'
import { getCurrentMonthRange } from '@/shared/utils/hisTable'

function formatYmd(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getPreviousMonthRange() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const end = new Date(now.getFullYear(), now.getMonth(), 0)
  return { desde: formatYmd(start), hasta: formatYmd(end) }
}

function getCurrentYearRange() {
  const now = new Date()
  const y = now.getFullYear()
  return { desde: `${y}-01-01`, hasta: `${y}-12-31` }
}

function extractEmpresas(res) {
  if (Array.isArray(res?.data?.empresas)) return res.data.empresas
  if (Array.isArray(res?.empresas)) return res.empresas
  if (Array.isArray(res?.data)) return res.data
  if (Array.isArray(res)) return res
  return []
}

function buildReqUrl(desde, hasta, estado = '') {
  const params = new URLSearchParams()
  if (desde) params.set('desde', desde)
  if (hasta) params.set('hasta', hasta)
  if (estado) params.set('estado', estado)
  const query = params.toString()
  return query ? `/requerimientos?${query}` : '/requerimientos'
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SkeletonCard count={1} variant="kpi" />
        <SkeletonCard count={1} variant="kpi" />
        <SkeletonCard count={1} variant="kpi" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7">
          <SkeletonCard count={1} lines={6} />
        </div>
        <div className="lg:col-span-5">
          <SkeletonCard count={1} lines={5} />
        </div>
      </div>
    </div>
  )
}

export function DashboardPage() {
  const [defaultRange] = useState(getCurrentMonthRange)
  const [desde, setDesde] = useState(defaultRange.desde)
  const [hasta, setHasta] = useState(defaultRange.hasta)
  const [showCustomRange, setShowCustomRange] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [empresas, setEmpresas] = useState([])
  const [cotizacionesTotal, setCotizacionesTotal] = useState(null)
  const [cotizacionesPorEstado, setCotizacionesPorEstado] = useState({})
  const [listasPorEstado, setListasPorEstado] = useState({})
  const [activasData, setActivasData] = useState({
    vencidas: [],
    proximas: [],
    truncated: false,
  })

  const [errors, setErrors] = useState({
    global: '',
    empresas: '',
    cotizaciones: '',
    activas: '',
  })
  const [loading, setLoading] = useState(true)
  const showSkeleton = useDelayedLoading(loading, { delayMs: 100, minDurationMs: 300 }) && !errors.global

  const presets = useMemo(() => {
    const esteMes = getCurrentMonthRange()
    const mesAnterior = getPreviousMonthRange()
    const esteAno = getCurrentYearRange()
    return [
      { id: 'mes', label: 'Este mes', ...esteMes },
      { id: 'anterior', label: 'Mes anterior', ...mesAnterior },
      { id: 'ano', label: 'Este año', ...esteAno },
    ]
  }, [])

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      const dateParams = {}
      if (desde) dateParams.desde = desde
      if (hasta) dateParams.hasta = hasta

      const [empRes, cotRes, cotEstadosRes, activasRes] = await Promise.allSettled([
        dashboardService.getEmpresasResumen(dateParams),
        dashboardService.getCotizacionesResumen({ per_page: 5 }),
        dashboardService.getCotizacionesPorEstado(),
        dashboardService.getCotizacionesActivas(),
      ])

      if (!active) return

      const nextErrors = {
        global: '',
        empresas: '',
        cotizaciones: '',
        activas: '',
      }

      if (empRes.status === 'fulfilled') {
        setEmpresas(extractEmpresas(empRes.value))
      } else {
        setEmpresas([])
        nextErrors.empresas = empRes.reason?.message || 'No se pudo cargar el desglose por empresa.'
      }

      if (cotRes.status === 'fulfilled') {
        setCotizacionesTotal(dashboardService.extractTotal(cotRes.value))
      } else {
        setCotizacionesTotal(null)
      }

      if (cotEstadosRes.status === 'fulfilled') {
        setCotizacionesPorEstado(cotEstadosRes.value.counts)
        setListasPorEstado(cotEstadosRes.value.listas)
      } else {
        setCotizacionesPorEstado({})
        setListasPorEstado({})
        nextErrors.cotizaciones =
          cotEstadosRes.reason?.message || 'No se pudo cargar el resumen de cotizaciones.'
      }

      if (activasRes.status === 'fulfilled') {
        setActivasData(activasRes.value)
      } else {
        setActivasData({ vencidas: [], proximas: [], truncated: false })
        nextErrors.activas =
          activasRes.reason?.message || 'No se pudieron cargar las cotizaciones por fecha límite.'
      }

      if (
        empRes.status === 'rejected' &&
        cotRes.status === 'rejected' &&
        cotEstadosRes.status === 'rejected' &&
        activasRes.status === 'rejected'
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

  const sinAutorizarCount = useMemo(() => {
    if (empresas.length === 0) return null
    return empresas.map(dashboardService.normalizeEmpresaRow).reduce((sum, item) => sum + item.sinAutorizar, 0)
  }, [empresas])

  const vencidasCount = activasData.vencidas.length
  const vencidasDisplay = errors.activas
    ? '—'
    : `${vencidasCount}${activasData.truncated && vencidasCount > 0 ? '+' : ''}`
  const borradorCount =
    Object.prototype.hasOwnProperty.call(cotizacionesPorEstado, 'borrador')
      ? cotizacionesPorEstado.borrador
      : null

  function resetAndReload(nextDesde = desde, nextHasta = hasta) {
    setLoading(true)
    setErrors({ global: '', empresas: '', cotizaciones: '', activas: '' })
    setDesde(nextDesde)
    setHasta(nextHasta)
  }

  function selectPreset(preset) {
    setShowCustomRange(false)
    resetAndReload(preset.desde, preset.hasta)
  }

  function handleRefresh() {
    setLoading(true)
    setErrors({ global: '', empresas: '', cotizaciones: '', activas: '' })
    setReloadKey((k) => k + 1)
  }

  const matchesPreset = presets.some((p) => p.desde === desde && p.hasta === hasta)
  const isCustomActive = showCustomRange || !matchesPreset

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">Panel de Logística</h1>
            <p className="text-sm text-brand-gray">Resumen operativo de requerimientos y cotizaciones.</p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="h-9 px-4 self-start sm:self-auto rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60 transition-colors cursor-pointer"
          >
            Actualizar
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-brand-gray">Periodo:</span>
          {presets.map((preset) => {
            const isActive = !showCustomRange && desde === preset.desde && hasta === preset.hasta
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-neutral-900 text-white border-neutral-900'
                    : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                }`}
              >
                {preset.label}
              </button>
            )
          })}
          <button
            type="button"
            aria-expanded={showCustomRange}
            onClick={() => setShowCustomRange((prev) => !prev)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
              isCustomActive
                ? 'bg-neutral-900 text-white border-neutral-900'
                : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
            }`}
          >
            Personalizado
          </button>
        </div>

        {showCustomRange && (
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
                onChange={(e) => resetAndReload(e.target.value, hasta)}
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
                onChange={(e) => resetAndReload(desde, e.target.value)}
                className="h-9 px-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>
          </div>
        )}
      </div>

      {errors.global && (
        <div className="p-4 rounded-xl bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
          {errors.global}
        </div>
      )}

      {showSkeleton ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-4 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/cotizaciones?estado=en_cotizacion"
              className={`p-4 rounded-xl border transition-colors hover:border-neutral-400 ${
                vencidasCount > 0 && !errors.activas
                  ? 'bg-red-50 border-red-200'
                  : 'bg-white border-neutral-200'
              }`}
            >
              <p
                className={`text-2xl font-bold tabular-nums ${
                  vencidasCount > 0 && !errors.activas ? 'text-brand-red' : 'text-neutral-900'
                }`}
              >
                {vencidasDisplay}
              </p>
              <p className="mt-0.5 text-xs text-neutral-700">Cotizaciones vencidas sin cerrar</p>
            </Link>

            <Link
              to={buildReqUrl(desde, hasta, 'S')}
              className={`p-4 rounded-xl border transition-colors hover:border-neutral-400 ${
                sinAutorizarCount > 0
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-white border-neutral-200'
              }`}
            >
              <p
                className={`text-2xl font-bold tabular-nums ${
                  sinAutorizarCount > 0 ? 'text-amber-800' : 'text-neutral-900'
                }`}
              >
                {sinAutorizarCount === null ? '—' : sinAutorizarCount}
              </p>
              <p className="mt-0.5 text-xs text-neutral-700">Requerimientos sin autorizar</p>
            </Link>

            <Link
              to="/cotizaciones?estado=borrador"
              className="bg-white p-4 rounded-xl border border-neutral-200 transition-colors hover:border-neutral-400"
            >
              <p className="text-2xl font-bold text-neutral-900 tabular-nums">
                {borradorCount === null ? '—' : borradorCount}
              </p>
              <p className="mt-0.5 text-xs text-neutral-700">Cotizaciones en borrador</p>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7">
              <CotizacionesUnificadasCard
                total={cotizacionesTotal}
                porEstado={cotizacionesPorEstado}
                listasPorEstado={listasPorEstado}
                activasData={activasData}
                error={errors.cotizaciones}
                activasError={errors.activas}
              />
            </div>

            <div className="lg:col-span-5">
              <EmpresasBreakdownCard
                empresas={empresas}
                desde={desde}
                hasta={hasta}
                error={errors.empresas}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
