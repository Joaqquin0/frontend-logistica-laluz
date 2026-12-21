import { useEffect, useState, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { requerimientosService } from '@/modules/compras/services/requerimientosService'
import { cotizacionesService } from '@/modules/compras/services/cotizacionesService'
import { CrearCotizacionModal } from '@/modules/compras/components/CrearCotizacionModal'
import { RequerimientoDetalleModal } from '@/modules/compras/components/RequerimientoDetalleModal'
import { SkeletonTable } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'

const SECTION_META = {
  requerimientos: {
    title: 'Requerimientos',
    subtitle: 'Requerimientos registrados en el HIS, separados por empresa y rango de fechas.',
  },
  cotizaciones: {
    title: 'Cotizaciones',
    subtitle: 'Cotizaciones del portal generadas a partir de requerimientos.',
  },
  consolidado: {
    title: 'Consolidado',
    subtitle: 'Artículos agrupados por empresa (razón social).',
  },
  proveedores: {
    title: 'Proveedores',
    subtitle: 'Catálogo de proveedores consultado desde el HIS.',
  },
}

const EMPRESAS = [
  'BDV0004',
  'CAPULLOS',
  'CLJAEN',
  'CLOFTALMO',
  'CLTACNA_TEST',
  'ETEL',
  'IOLL',
  'SELUCE',
]

const ESTADOS_REQ = [
  { value: '', label: 'Todos (sin anulados)' },
  { value: 'S', label: 'Sin autorizar (S)' },
  { value: 'A', label: 'Autorizado (A)' },
  { value: 'C', label: 'Con conformidad (C)' },
  { value: 'X', label: 'Anulado (X)' },
]

const ESTADOS_CONSOLIDADO = [
  { value: 'A', label: 'Autorizado (A)' },
  { value: 'todos', label: 'Todos' },
  { value: 'S', label: 'Sin autorizar (S)' },
  { value: 'C', label: 'Con conformidad (C)' },
  { value: 'X', label: 'Anulado (X)' },
]

const ESTADOS_COT = [
  { value: '', label: 'Todos' },
  { value: 'borrador', label: 'Borrador' },
  { value: 'en_cotizacion', label: 'En cotización' },
  { value: 'adjudicada', label: 'Adjudicada' },
  { value: 'anulada', label: 'Anulada' },
]

const PAGE_SIZE_OPTIONS = [10, 20, 50]
const HIDDEN_COLUMNS = new Set(['empresa_db'])

const COLUMN_LABELS = {
  razon_social: 'Razón social',
  sede: 'Sede',
  ano_periodo: 'Año',
  cod_periodo: 'Periodo',
  num_requeri: 'N° Req.',
  nro_requerimiento: 'N° Req.',
  fecha: 'Fecha',
  fec_requeri: 'Fecha',
  fecha_requerimiento: 'Fecha',
  fec_emision: 'Fecha',
  ind_estado: 'Estado',
  estado: 'Estado',
  estado_nombre: 'Estado',
  area: 'Área',
  nom_area: 'Área',
  solicitante: 'Solicitante',
  usuario: 'Usuario',
  observacion: 'Observación',
  items_count: 'Ítems',
  total_items: 'Ítems',
  cantidad: 'Cantidad',
  cod_articulo: 'Código',
  des_articulo: 'Artículo',
  descripcion: 'Descripción',
  unidad: 'Unidad',
  ultimo_precio: 'Últ. precio (c/IGV)',
  titulo: 'Título',
  moneda: 'Moneda',
  fecha_limite: 'Fecha límite',
  ruc: 'RUC',
  telefono: 'Teléfono',
  celular: 'Celular',
  correo: 'Correo',
  contacto: 'Contacto',
}

const ESTADO_BADGES = {
  S: { label: 'Sin autorizar', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  A: { label: 'Autorizado', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  C: { label: 'Con conformidad', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  X: { label: 'Anulado', className: 'bg-brand-red/10 text-brand-red border-brand-red/30' },
  borrador: { label: 'Borrador', className: 'bg-neutral-100 text-neutral-700 border-neutral-200' },
  en_cotizacion: { label: 'En cotización', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  adjudicada: { label: 'Adjudicada', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  anulada: { label: 'Anulada', className: 'bg-brand-red/10 text-brand-red border-brand-red/30' },
}

function getCurrentMonthRange() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const monthStr = String(month).padStart(2, '0')
  const lastDay = new Date(year, month, 0).getDate()
  return {
    desde: `${year}-${monthStr}-01`,
    hasta: `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`,
  }
}

function formatColumnLabel(key) {
  const normalized = key.toLowerCase()
  if (COLUMN_LABELS[normalized]) return COLUMN_LABELS[normalized]
  const clean = key.replace(/_/g, ' ').toLowerCase()
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

function formatCellValue(col, value) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'object') return JSON.stringify(value)

  const colLower = col.toLowerCase()
  if (colLower === 'ind_estado' || colLower === 'estado') {
    const badge = ESTADO_BADGES[String(value)]
    if (badge) {
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${badge.className}`}
        >
          {badge.label}
        </span>
      )
    }
  }

  return String(value)
}

function extractList(response) {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.data?.data)) return response.data.data
  if (Array.isArray(response?.data?.requerimientos)) return response.data.requerimientos
  if (Array.isArray(response?.data?.proveedores)) return response.data.proveedores
  if (Array.isArray(response?.data?.items)) return response.data.items
  return []
}

function getEstadoOptions(tab) {
  if (tab === 'cotizaciones') return ESTADOS_COT
  if (tab === 'consolidado') return ESTADOS_CONSOLIDADO
  return ESTADOS_REQ
}

function getReqKey(row) {
  const empresa = row.empresa_db ?? row.EMPRESA_DB ?? ''
  const ano = row.ano_periodo ?? row.ANO_PERIODO ?? ''
  const periodo = row.cod_periodo ?? row.COD_PERIODO ?? ''
  const num = row.num_requeri ?? row.NUM_REQUERI ?? ''
  return `${empresa}|${ano}|${periodo}|${num}`
}

function toCotizacionReq(row) {
  return {
    empresa_db: String(row.empresa_db ?? row.EMPRESA_DB ?? ''),
    ano_periodo: String(row.ano_periodo ?? row.ANO_PERIODO ?? ''),
    cod_periodo: String(row.cod_periodo ?? row.COD_PERIODO ?? ''),
    num_requeri: String(row.num_requeri ?? row.NUM_REQUERI ?? ''),
  }
}

export function ComprasPage({ section = 'requerimientos' }) {
  const [defaultRange] = useState(getCurrentMonthRange)
  const [empresaDb, setEmpresaDb] = useState(section === 'proveedores' ? 'BDV0004' : '')
  const [estado, setEstado] = useState(section === 'consolidado' ? 'A' : '')
  const [desde, setDesde] = useState(defaultRange.desde)
  const [hasta, setHasta] = useState(defaultRange.hasta)
  const [buscar, setBuscar] = useState('')
  const [debouncedBuscar, setDebouncedBuscar] = useState('')

  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [serverPagination, setServerPagination] = useState(null)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [hint, setHint] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [selectedReqMap, setSelectedReqMap] = useState({})
  const [modalOpen, setModalOpen] = useState(false)
  const [detalleReq, setDetalleReq] = useState(null)

  const meta = SECTION_META[section] ?? SECTION_META.requerimientos
  const isDateRangeTab = section === 'requerimientos' || section === 'consolidado'
  const isServerPaginated = section === 'cotizaciones'
  const showSkeleton = useDelayedLoading(loading, { delayMs: 100, minDurationMs: 300 }) && !error

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedBuscar(buscar)
    }, 350)
    return () => clearTimeout(timer)
  }, [buscar])

  const fetchList = useCallback(async () => {
    const params = {}
    const term = debouncedBuscar.trim()

    if (section === 'proveedores') {
      if (term.length < 3) {
        return { skip: true, message: 'Ingresa al menos 3 caracteres para buscar proveedores.' }
      }
      params.buscar = term
      if (empresaDb) params.empresa_db = empresaDb
      return requerimientosService.getProveedores(params)
    }

    if (term) params.buscar = term

    if (section === 'requerimientos') {
      if (desde) params.desde = desde
      if (hasta) params.hasta = hasta
      if (estado) params.estado = estado
      return requerimientosService.getRequerimientos(params)
    }

    if (section === 'consolidado') {
      if (desde) params.desde = desde
      if (hasta) params.hasta = hasta
      if (estado) params.estado = estado
      return requerimientosService.getConsolidado(params)
    }

    if (estado) params.estado = estado
    params.page = page
    params.per_page = perPage
    return cotizacionesService.getAll(params)
  }, [section, empresaDb, estado, desde, hasta, debouncedBuscar, page, perPage])

  useEffect(() => {
    let active = true

    fetchList()
      .then((response) => {
        if (!active) return
        if (response?.skip) {
          setItems([])
          setServerPagination(null)
          setHint(response.message)
          setError('')
          return
        }

        const list = extractList(response)
        setHint('')
        setItems(list)
        setError('')

        if (isServerPaginated && typeof response?.total === 'number') {
          setServerPagination({
            currentPage: response.current_page ?? page,
            lastPage: response.last_page ?? 1,
            total: response.total,
            from: response.from ?? (list.length > 0 ? 1 : 0),
            to: response.to ?? list.length,
          })
        } else {
          setServerPagination(null)
        }
      })
      .catch((err) => {
        if (!active) return
        setHint('')
        setItems([])
        setServerPagination(null)
        setError(err.message || 'Error al consultar el servicio.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchList, reloadKey, isServerPaginated, page])

  const empresaCounts = useMemo(() => {
    const counts = {}
    if (!isDateRangeTab) return counts
    for (const row of items) {
      const key = row.empresa_db ?? row.EMPRESA_DB ?? ''
      if (key) {
        counts[key] = (counts[key] ?? 0) + 1
      }
    }
    return counts
  }, [items, isDateRangeTab])

  const filteredItems = useMemo(() => {
    if (!isDateRangeTab || !empresaDb) return items
    return items.filter((row) => (row.empresa_db ?? row.EMPRESA_DB ?? '') === empresaDb)
  }, [items, isDateRangeTab, empresaDb])

  const visibleColumns = useMemo(() => {
    if (filteredItems.length === 0) return []
    const cols = Object.keys(filteredItems[0]).filter(
      (col) => !HIDDEN_COLUMNS.has(col.toLowerCase()),
    )
    const razonIndex = cols.findIndex((col) => col.toLowerCase() === 'razon_social')
    if (razonIndex > 0) {
      const [razonCol] = cols.splice(razonIndex, 1)
      cols.unshift(razonCol)
    }
    return cols.slice(0, 8)
  }, [filteredItems])

  const totalItems = isServerPaginated
    ? (serverPagination?.total ?? filteredItems.length)
    : filteredItems.length
  const totalPages = isServerPaginated
    ? Math.max(1, serverPagination?.lastPage ?? 1)
    : Math.max(1, Math.ceil(filteredItems.length / perPage))
  const safePage = Math.min(page, totalPages)

  const paginatedItems = useMemo(() => {
    if (isServerPaginated) return filteredItems
    const start = (safePage - 1) * perPage
    return filteredItems.slice(start, start + perPage)
  }, [isServerPaginated, filteredItems, safePage, perPage])

  const rangeFrom =
    totalItems === 0
      ? 0
      : isServerPaginated
        ? (serverPagination?.from ?? 1)
        : (safePage - 1) * perPage + 1
  const rangeTo =
    totalItems === 0
      ? 0
      : isServerPaginated
        ? (serverPagination?.to ?? filteredItems.length)
        : Math.min(safePage * perPage, totalItems)

  const selectedRequerimientos = useMemo(
    () => Object.values(selectedReqMap),
    [selectedReqMap],
  )

  function toggleRowSelection(row) {
    const key = getReqKey(row)
    setSelectedReqMap((prev) => {
      if (prev[key]) {
        const next = { ...prev }
        delete next[key]
        return next
      }
      return { ...prev, [key]: toCotizacionReq(row) }
    })
  }

  function triggerReload() {
    setLoading(true)
    setError('')
    setReloadKey((k) => k + 1)
  }

  function handleEmpresaChange(value) {
    if (section === 'proveedores') {
      setLoading(true)
      setError('')
    }
    setPage(1)
    setEmpresaDb(value)
  }

  function handleEstadoChange(value) {
    setLoading(true)
    setError('')
    setPage(1)
    setEstado(value)
  }

  function handleDesdeChange(value) {
    setLoading(true)
    setError('')
    setPage(1)
    setDesde(value)
  }

  function handleHastaChange(value) {
    setLoading(true)
    setError('')
    setPage(1)
    setHasta(value)
  }

  function handleBuscarChange(value) {
    setLoading(true)
    setError('')
    setPage(1)
    setBuscar(value)
  }

  function handlePerPageChange(value) {
    const nextSize = Number(value)
    if (isServerPaginated) setLoading(true)
    setPerPage(nextSize)
    setPage(1)
  }

  function handlePageChange(nextPage) {
    if (nextPage < 1 || nextPage > totalPages || nextPage === safePage) return
    if (isServerPaginated) setLoading(true)
    setPage(nextPage)
  }

  function handleCotizacionCreated(response) {
    const createdId = response?.data?.id ?? response?.id
    setSuccessMsg(
      createdId
        ? `Cotización #${createdId} creada correctamente.`
        : 'Cotización creada correctamente.',
    )
    setSelectedReqMap({})
    if (section === 'cotizaciones') {
      triggerReload()
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{meta.title}</h1>
          <p className="text-sm text-brand-gray">{meta.subtitle}</p>
        </div>

        {(section === 'cotizaciones' || section === 'requerimientos') && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2.5 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark transition-colors cursor-pointer shrink-0"
          >
            {section === 'requerimientos' && selectedRequerimientos.length > 0
              ? `Crear cotización (${selectedRequerimientos.length})`
              : '+ Nueva cotización'}
          </button>
        )}
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center justify-between gap-4">
          <span>{successMsg}</span>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            className="text-emerald-700 hover:text-emerald-900 font-bold cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-wrap items-end gap-4">
        {section !== 'proveedores' && (
          <div className="space-y-1">
            <label htmlFor="estado-filter" className="block text-xs font-medium text-brand-gray">
              Estado
            </label>
            <select
              id="estado-filter"
              value={estado}
              onChange={(e) => handleEstadoChange(e.target.value)}
              className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
            >
              {getEstadoOptions(section).map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {isDateRangeTab && (
          <>
            <div className="space-y-1">
              <label htmlFor="desde-filter" className="block text-xs font-medium text-brand-gray">
                Desde
              </label>
              <input
                id="desde-filter"
                type="date"
                value={desde}
                onChange={(e) => handleDesdeChange(e.target.value)}
                className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="hasta-filter" className="block text-xs font-medium text-brand-gray">
                Hasta
              </label>
              <input
                id="hasta-filter"
                type="date"
                value={hasta}
                onChange={(e) => handleHastaChange(e.target.value)}
                className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>
          </>
        )}

        <div className="flex-1 min-w-52 space-y-1">
          <label htmlFor="buscar-filter" className="block text-xs font-medium text-brand-gray">
            Buscar{section === 'proveedores' ? ' (mín. 3 caracteres)' : ''}
          </label>
          <input
            id="buscar-filter"
            type="text"
            value={buscar}
            onChange={(e) => handleBuscarChange(e.target.value)}
            placeholder={
              section === 'proveedores'
                ? 'RUC o razón social...'
                : 'Código, descripción o título...'
            }
            className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          />
        </div>

        <button
          type="button"
          onClick={triggerReload}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-medium hover:bg-brand-red-dark disabled:opacity-50 transition-colors cursor-pointer"
        >
          {loading ? 'Consultando...' : 'Actualizar'}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
          {error}
        </div>
      )}

      {section !== 'cotizaciones' && !showSkeleton && !error && (
        <div className="flex flex-wrap items-center gap-2">
          {isDateRangeTab && (
            <button
              type="button"
              onClick={() => handleEmpresaChange('')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                empresaDb === ''
                  ? 'bg-brand-red text-white border-brand-red'
                  : 'bg-white text-neutral-700 border-neutral-200 hover:border-brand-red hover:text-brand-red'
              }`}
            >
              <span>Todas</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  empresaDb === '' ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-600'
                }`}
              >
                {items.length}
              </span>
            </button>
          )}

          {EMPRESAS.map((emp) => {
            const count = empresaCounts[emp] ?? 0
            const isSelected = empresaDb === emp
            return (
              <button
                key={emp}
                type="button"
                onClick={() => handleEmpresaChange(emp)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-brand-red text-white border-brand-red'
                    : 'bg-white text-neutral-700 border-neutral-200 hover:border-brand-red hover:text-brand-red'
                }`}
              >
                <span>{emp}</span>
                {isDateRangeTab && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      <div className="bg-white rounded-xl border border-neutral-200 shadow-xs overflow-hidden">
        {showSkeleton ? (
          <SkeletonTable rows={Math.min(perPage, 8)} columns={6} />
        ) : hint ? (
          <div className="p-8 text-center text-sm text-brand-gray animate-fade-in">
            {hint}
          </div>
        ) : paginatedItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-gray animate-fade-in">
            No hay registros para los filtros seleccionados.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto animate-fade-in">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase text-brand-gray">
                  <tr>
                    {section === 'requerimientos' && (
                      <th className="px-4 py-3 w-10">
                        <span className="sr-only">Seleccionar</span>
                      </th>
                    )}
                    {visibleColumns.map((col) => (
                      <th key={col} className="px-4 py-3 font-semibold whitespace-nowrap">
                        {formatColumnLabel(col)}
                      </th>
                    ))}
                    {(section === 'cotizaciones' || section === 'requerimientos') && (
                      <th className="px-4 py-3 font-semibold whitespace-nowrap text-right">
                        Acciones
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {paginatedItems.map((row, idx) => {
                    const reqKey = section === 'requerimientos' ? getReqKey(row) : ''
                    const isChecked = section === 'requerimientos' && Boolean(selectedReqMap[reqKey])
                    return (
                      <tr
                        key={`${row.empresa_db ?? ''}-${row.id ?? row.num_requeri ?? idx}`}
                        className={`hover:bg-neutral-50 ${isChecked ? 'bg-brand-red/5' : ''}`}
                      >
                        {section === 'requerimientos' && (
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleRowSelection(row)}
                              className="rounded border-neutral-300 accent-brand-red cursor-pointer"
                              aria-label="Seleccionar requerimiento"
                            />
                          </td>
                        )}
                        {visibleColumns.map((col) => (
                          <td key={col} className="px-4 py-3 text-neutral-700 whitespace-nowrap">
                            {formatCellValue(col, row[col])}
                          </td>
                        ))}
                        {section === 'requerimientos' && (
                          <td className="px-4 py-3 whitespace-nowrap text-right">
                            <button
                              type="button"
                              onClick={() => setDetalleReq(toCotizacionReq(row))}
                              className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-neutral-100 text-neutral-700 hover:bg-brand-red hover:text-white transition-colors cursor-pointer"
                            >
                              Ver ítems
                            </button>
                          </td>
                        )}
                        {section === 'cotizaciones' && (
                          <td className="px-4 py-3 whitespace-nowrap text-right">
                            {row.id !== undefined ? (
                              <Link
                                to={`/cotizaciones/${row.id}`}
                                className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-brand-red/10 text-brand-red hover:bg-brand-red hover:text-white transition-colors"
                              >
                                Ver detalle
                              </Link>
                            ) : (
                              '—'
                            )}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-neutral-200 bg-neutral-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm">
              <div className="flex items-center gap-3 text-xs text-brand-gray">
                <span>
                  Mostrando <span className="font-semibold text-neutral-700">{rangeFrom}</span>–
                  <span className="font-semibold text-neutral-700">{rangeTo}</span> de{' '}
                  <span className="font-semibold text-neutral-700">{totalItems}</span> registros
                </span>
                <label className="inline-flex items-center gap-1.5">
                  <span>Filas:</span>
                  <select
                    value={perPage}
                    onChange={(e) => handlePerPageChange(e.target.value)}
                    className="px-2 py-1 rounded border border-neutral-300 bg-white text-neutral-700 focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
                  >
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(safePage - 1)}
                  disabled={safePage <= 1 || loading}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-700 hover:border-brand-red hover:text-brand-red disabled:opacity-40 disabled:hover:border-neutral-300 disabled:hover:text-neutral-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  Anterior
                </button>
                <span className="text-xs text-brand-gray px-1">
                  Página <span className="font-semibold text-neutral-700">{safePage}</span> de{' '}
                  <span className="font-semibold text-neutral-700">{totalPages}</span>
                </span>
                <button
                  type="button"
                  onClick={() => handlePageChange(safePage + 1)}
                  disabled={safePage >= totalPages || loading}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-700 hover:border-brand-red hover:text-brand-red disabled:opacity-40 disabled:hover:border-neutral-300 disabled:hover:text-neutral-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  Siguiente
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <CrearCotizacionModal
        key={`${modalOpen}-${selectedRequerimientos.length}`}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialRequerimientos={section === 'requerimientos' ? selectedRequerimientos : []}
        onCreated={handleCotizacionCreated}
      />

      <RequerimientoDetalleModal
        key={detalleReq ? `${detalleReq.empresa_db}-${detalleReq.ano_periodo}-${detalleReq.cod_periodo}-${detalleReq.num_requeri}` : 'closed'}
        req={detalleReq}
        onClose={() => setDetalleReq(null)}
      />
    </section>
  )
}
