import { Fragment, useEffect, useState, useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { requerimientosService } from '@/modules/requerimientos/services/requerimientosService'
import { RequerimientoDetalleModal } from '@/modules/requerimientos/components/RequerimientoDetalleModal'
import { RequerimientoItemsPanel } from '@/modules/requerimientos/components/RequerimientoItemsPanel'
import {
  getItemCodes,
  isNumericItemColumn,
  normalizeDetalle,
} from '@/modules/requerimientos/utils/requerimientoItems'
import { CrearCotizacionModal } from '@/modules/cotizaciones/components/CrearCotizacionModal'
import { EmpresaChips } from '@/shared/components/EmpresaChips'
import { TablePagination } from '@/shared/components/TablePagination'
import { SkeletonTable } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'
import {
  countByEmpresa,
  extractList,
  formatColumnLabel,
  getCellClass,
  getCurrentMonthRange,
  getVisibleColumns,
  getWrapColumns,
  renderCell,
} from '@/shared/utils/hisTable'

const ESTADOS_REQ = [
  { value: '', label: 'Todos (sin anulados)' },
  { value: 'S', label: 'Sin autorizar (S)' },
  { value: 'A', label: 'Autorizado (A)' },
  { value: 'C', label: 'Con conformidad (C)' },
  { value: 'X', label: 'Anulado (X)' },
]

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

function parseSortableDate(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = trimmed.match(/^(\d{2})[/-](\d{2})[/-](\d{4})(?:\s.*)?$/)
  if (dmy) {
    const ms = Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]))
    return Number.isNaN(ms) ? null : ms
  }
  // YYYY-MM-DD (optional time)
  const ymd = trimmed.match(/^(\d{4})[/-](\d{2})[/-](\d{2})(?:[T\s].*)?$/)
  if (ymd) {
    const ms = Date.parse(trimmed)
    return Number.isNaN(ms) ? null : ms
  }
  return null
}

function compareRowValues(a, b, direction) {
  const emptyA = a === null || a === undefined || a === ''
  const emptyB = b === null || b === undefined || b === ''
  if (emptyA && emptyB) return 0
  if (emptyA) return 1
  if (emptyB) return -1

  let result
  const dateA = parseSortableDate(a)
  const dateB = parseSortableDate(b)
  if (dateA !== null && dateB !== null) {
    result = dateA - dateB
  } else {
    const numA = Number(String(a).trim())
    const numB = Number(String(b).trim())
    if (
      String(a).trim() !== '' &&
      String(b).trim() !== '' &&
      Number.isFinite(numA) &&
      Number.isFinite(numB)
    ) {
      result = numA - numB
    } else {
      result = String(a).localeCompare(String(b), 'es', {
        numeric: true,
        sensitivity: 'base',
      })
    }
  }

  return direction === 'asc' ? result : -result
}

export function RequerimientosPage() {
  const [searchParams] = useSearchParams()
  const [defaultRange] = useState(getCurrentMonthRange)
  const validEstados = new Set(['S', 'A', 'C', 'X'])
  const isValidDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
  const initialEmpresa = searchParams.get('empresa_db') || ''
  const initialEstado = validEstados.has(searchParams.get('estado')) ? searchParams.get('estado') : ''
  const initialDesde = isValidDate(searchParams.get('desde')) ? searchParams.get('desde') : defaultRange.desde
  const initialHasta = isValidDate(searchParams.get('hasta')) ? searchParams.get('hasta') : defaultRange.hasta

  const [empresaDb, setEmpresaDb] = useState(initialEmpresa)
  const [ubicacionDe, setUbicacionDe] = useState('')
  const [estado, setEstado] = useState(initialEstado)
  const [desde, setDesde] = useState(initialDesde)
  const [hasta, setHasta] = useState(initialHasta)
  const [buscar, setBuscar] = useState('')
  const [debouncedBuscar, setDebouncedBuscar] = useState('')

  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'desc' })

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // reqKey -> { empresa_db, ano_periodo, cod_periodo, num_requeri, articulos? }
  // Sin `articulos` = requerimiento completo; con `articulos` = solo esos ítems.
  const [selectedReqMap, setSelectedReqMap] = useState({})
  const [expandedMap, setExpandedMap] = useState({})
  // reqKey -> { status: 'loading' | 'ok' | 'error', items, error }
  const [itemsCache, setItemsCache] = useState({})
  const [modalOpen, setModalOpen] = useState(false)
  const [detalleReq, setDetalleReq] = useState(null)

  const showSkeleton = useDelayedLoading(loading, { delayMs: 100, minDurationMs: 300 }) && !error

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedBuscar(buscar), 350)
    return () => clearTimeout(timer)
  }, [buscar])

  const fetchList = useCallback(async (signal) => {
    const params = {}
    if (desde) params.desde = desde
    if (hasta) params.hasta = hasta
    if (estado) params.estado = estado
    if (debouncedBuscar.trim()) params.buscar = debouncedBuscar.trim()
    return requerimientosService.getRequerimientos(params, { signal })
  }, [desde, hasta, estado, debouncedBuscar])

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    fetchList(controller.signal)
      .then((res) => {
        if (!active) return
        setItems(extractList(res))
        setError('')
      })
      .catch((err) => {
        if (!active || err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || err?.name === 'AbortError') {
          return
        }
        setItems([])
        setError(err.message || 'Error al consultar requerimientos.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [fetchList, reloadKey])

  const empresaCounts = useMemo(() => countByEmpresa(items), [items])
  const areaOptions = useMemo(() => {
    const unique = new Set()
    for (const row of items) {
      const value = String(row.ubicacion_de ?? row.UBICACION_DE ?? '').trim()
      if (value) unique.add(value)
    }
    return [...unique].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }))
  }, [items])
  const activeUbicacionDe = ubicacionDe && areaOptions.includes(ubicacionDe) ? ubicacionDe : ''
  const filteredItems = useMemo(() => {
    return items.filter((row) => {
      if (empresaDb && (row.empresa_db ?? row.EMPRESA_DB ?? '') !== empresaDb) return false
      if (activeUbicacionDe) {
        const value = String(row.ubicacion_de ?? row.UBICACION_DE ?? '').trim()
        if (value !== activeUbicacionDe) return false
      }
      return true
    })
  }, [items, empresaDb, activeUbicacionDe])

  const visibleColumns = useMemo(() => {
    const cols = getVisibleColumns(filteredItems)
    const reqIdx = cols.findIndex((c) => {
      const lower = c.toLowerCase()
      return lower === 'num_requeri' || lower === 'nro_requerimiento'
    })
    if (reqIdx > 0) {
      const [reqCol] = cols.splice(reqIdx, 1)
      cols.unshift(reqCol)
    }
    return cols
  }, [filteredItems])
  const wrapColumns = useMemo(
    () => getWrapColumns(filteredItems, visibleColumns),
    [filteredItems, visibleColumns],
  )
  const sortedItems = useMemo(() => {
    if (!sortConfig.key) return filteredItems
    const { key, direction } = sortConfig
    return [...filteredItems].sort((a, b) => compareRowValues(a[key], b[key], direction))
  }, [filteredItems, sortConfig])

  const totalItems = sortedItems.length
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = useMemo(
    () => sortedItems.slice((safePage - 1) * perPage, safePage * perPage),
    [sortedItems, safePage, perPage],
  )
  const rangeFrom = totalItems === 0 ? 0 : (safePage - 1) * perPage + 1
  const rangeTo = Math.min(safePage * perPage, totalItems)
  const selectedRequerimientos = useMemo(() => Object.values(selectedReqMap), [selectedReqMap])
  const partialCount = selectedRequerimientos.filter((r) => Array.isArray(r.articulos)).length
  const activeReqKey = detalleReq ? getReqKey(detalleReq) : null
  const tableColSpan = visibleColumns.length + 2

  function handleSort(col) {
    setPage(1)
    setSortConfig((prev) => {
      if (prev.key === col) {
        return { key: col, direction: prev.direction === 'desc' ? 'asc' : 'desc' }
      }
      return { key: col, direction: 'desc' }
    })
  }

  function updateFilter(setter, value) {
    setLoading(true)
    setError('')
    setPage(1)
    setter(value)
  }

  // Sin selección o selección parcial → requerimiento completo. Completo → se quita.
  function toggleRowSelection(row) {
    const key = getReqKey(row)
    setSelectedReqMap((prev) => {
      const entry = prev[key]
      if (entry && !Array.isArray(entry.articulos)) {
        const next = { ...prev }
        delete next[key]
        return next
      }
      return { ...prev, [key]: toCotizacionReq(row) }
    })
  }

  function toggleItemSelection(row, code) {
    const key = getReqKey(row)
    const allCodes = getItemCodes(itemsCache[key]?.items)
    if (!code || allCodes.length === 0) return

    setSelectedReqMap((prev) => {
      const entry = prev[key]
      const current = new Set(entry ? (entry.articulos ?? allCodes) : [])
      if (current.has(code)) current.delete(code)
      else current.add(code)

      const nextCodes = allCodes.filter((c) => current.has(c))
      const next = { ...prev }
      if (nextCodes.length === 0) {
        delete next[key]
      } else if (nextCodes.length === allCodes.length) {
        next[key] = toCotizacionReq(row)
      } else {
        next[key] = { ...toCotizacionReq(row), articulos: nextCodes }
      }
      return next
    })
  }

  function loadItems(row, { force = false } = {}) {
    const key = getReqKey(row)
    const cached = itemsCache[key]
    if (!force && cached && cached.status !== 'error') return

    const req = toCotizacionReq(row)
    setItemsCache((prev) => ({ ...prev, [key]: { status: 'loading', items: [] } }))
    requerimientosService
      .getRequerimientoDetalle(req.empresa_db, req.ano_periodo, req.cod_periodo, req.num_requeri)
      .then((res) => {
        setItemsCache((prev) => ({
          ...prev,
          [key]: { status: 'ok', items: normalizeDetalle(res).items },
        }))
      })
      .catch((err) => {
        setItemsCache((prev) => ({
          ...prev,
          [key]: {
            status: 'error',
            items: [],
            error: err.message || 'No se pudieron cargar los ítems del requerimiento.',
          },
        }))
      })
  }

  function toggleExpanded(row) {
    const key = getReqKey(row)
    const willExpand = !expandedMap[key]
    setExpandedMap((prev) => ({ ...prev, [key]: willExpand }))
    if (willExpand) loadItems(row)
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Requerimientos</h1>
          <p className="text-sm text-brand-gray">
            Requerimientos registrados en el HIS, separados por empresa y rango de fechas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          disabled={selectedRequerimientos.length === 0}
          className="px-4 py-2.5 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
        >
          {selectedRequerimientos.length > 0
            ? `Generar cotización (${selectedRequerimientos.length} req.)`
            : 'Generar cotización'}
        </button>
      </div>

      {selectedRequerimientos.length > 0 && (
        <p className="-mt-3 text-xs text-brand-gray">
          {selectedRequerimientos.length} requerimiento(s) seleccionado(s)
          {partialCount > 0 ? ` · ${partialCount} con solo algunos ítems` : ''}. Despliega una
          fila con ▸ para elegir ítems específicos.
          <button
            type="button"
            onClick={() => setSelectedReqMap({})}
            className="ml-2 font-medium text-brand-red hover:underline cursor-pointer"
          >
            Limpiar selección
          </button>
        </p>
      )}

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
        <div className="space-y-1">
          <label htmlFor="req-estado" className="block text-xs font-medium text-brand-gray">
            Estado
          </label>
          <select
            id="req-estado"
            value={estado}
            onChange={(e) => updateFilter(setEstado, e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          >
            {ESTADOS_REQ.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="req-area" className="block text-xs font-medium text-brand-gray">
            Área
          </label>
          <select
            id="req-area"
            value={activeUbicacionDe}
            onChange={(e) => {
              setPage(1)
              setUbicacionDe(e.target.value)
            }}
            disabled={areaOptions.length === 0}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red disabled:opacity-50 disabled:cursor-not-allowed max-w-56"
          >
            <option value="">Todas</option>
            {areaOptions.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="req-desde" className="block text-xs font-medium text-brand-gray">
            Desde
          </label>
          <input
            id="req-desde"
            type="date"
            value={desde}
            onChange={(e) => updateFilter(setDesde, e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="req-hasta" className="block text-xs font-medium text-brand-gray">
            Hasta
          </label>
          <input
            id="req-hasta"
            type="date"
            value={hasta}
            onChange={(e) => updateFilter(setHasta, e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          />
        </div>

        <div className="flex-1 min-w-52 space-y-1">
          <label htmlFor="req-buscar" className="block text-xs font-medium text-brand-gray">
            Buscar
          </label>
          <input
            id="req-buscar"
            type="text"
            value={buscar}
            onChange={(e) => updateFilter(setBuscar, e.target.value)}
            placeholder="Código o descripción..."
            className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setLoading(true)
            setError('')
            setItemsCache({})
            setExpandedMap({})
            setReloadKey((k) => k + 1)
          }}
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

      {!showSkeleton && !error && (
        <EmpresaChips
          empresaDb={empresaDb}
          onSelect={(val) => {
            setPage(1)
            setEmpresaDb(val)
          }}
          showAll
          totalCount={items.length}
          counts={empresaCounts}
        />
      )}

      <div className="@container bg-white rounded-xl border border-neutral-200 shadow-xs overflow-hidden">
        {showSkeleton ? (
          <SkeletonTable rows={Math.min(perPage, 8)} columns={6} />
        ) : paginatedItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-gray animate-fade-in">
            No hay registros para los filtros seleccionados.
          </div>
        ) : (
          <>
            <div className="max-h-[70vh] overflow-auto animate-fade-in">
              <table className="w-full text-left text-xs @2xl:text-sm">
                <thead className="sticky top-0 z-10 bg-neutral-50 shadow-[inset_0_-1px_0_#e5e5e5] text-xs uppercase text-brand-gray">
                  <tr>
                    <th className="w-9 @2xl:w-10 p-0">
                      <span className="sr-only">Desplegar ítems</span>
                    </th>
                    <th className="w-10 @2xl:w-11 p-0">
                      <span className="sr-only">Seleccionar</span>
                    </th>
                    {visibleColumns.map((col) => {
                      const isActive = sortConfig.key === col
                      const isNum = isNumericItemColumn(col)
                      const arrow = isActive
                        ? sortConfig.direction === 'desc'
                          ? '↓'
                          : '↑'
                        : '↕'
                      return (
                        <th
                          key={col}
                          aria-sort={
                            isActive
                              ? sortConfig.direction === 'asc'
                                ? 'ascending'
                                : 'descending'
                              : 'none'
                          }
                          className={`px-2 @2xl:px-3 py-2.5 @2xl:py-3 font-semibold whitespace-nowrap ${
                            isNum ? 'text-right' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSort(col)}
                            className={`inline-flex items-center gap-1 uppercase hover:text-neutral-900 transition-colors cursor-pointer ${
                              isActive ? 'text-brand-red' : ''
                            }`}
                          >
                            <span>{formatColumnLabel(col)}</span>
                            <span className="text-[10px] leading-none" aria-hidden="true">
                              {arrow}
                            </span>
                          </button>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {paginatedItems.map((row, idx) => {
                    const reqKey = getReqKey(row)
                    const entry = selectedReqMap[reqKey]
                    const isPartial = Boolean(entry) && Array.isArray(entry.articulos)
                    const isChecked = Boolean(entry) && !isPartial
                    const isExpanded = Boolean(expandedMap[reqKey])
                    const itemsState = itemsCache[reqKey]
                    const isActiveRow = activeReqKey === reqKey
                    const rowClass = isActiveRow
                      ? 'bg-neutral-100 shadow-[inset_3px_0_0_#525252] hover:bg-neutral-100'
                      : entry
                        ? 'bg-brand-red/5 shadow-[inset_3px_0_0_#B11A1A] hover:bg-brand-red/10'
                        : 'hover:bg-neutral-50'
                    const allCodes = getItemCodes(itemsState?.items)
                    const selectedCodes = new Set(entry ? (entry.articulos ?? allCodes) : [])
                    return (
                      <Fragment key={`${reqKey}-${idx}`}>
                      <tr className={`transition-colors ${rowClass}`}>
                        <td className="p-0 w-10">
                          <button
                            type="button"
                            onClick={() => toggleExpanded(row)}
                            aria-expanded={isExpanded}
                            aria-label={isExpanded ? 'Ocultar ítems' : 'Ver ítems'}
                            title={isExpanded ? 'Ocultar ítems' : 'Ver y seleccionar ítems'}
                            className="flex items-center justify-center w-10 h-11 text-neutral-600 hover:text-brand-red transition-colors cursor-pointer"
                          >
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              className={`w-4 h-4 transition-transform ${
                                isExpanded ? 'rotate-90 text-brand-red' : ''
                              }`}
                            >
                              <path
                                fillRule="evenodd"
                                d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </button>
                        </td>
                        <td className="p-0 w-11">
                          <label className="flex items-center justify-center w-11 h-11 min-w-[40px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              ref={(el) => {
                                if (el) el.indeterminate = isPartial
                              }}
                              onChange={() => toggleRowSelection(row)}
                              className="w-4 h-4 rounded border-neutral-300 accent-brand-red cursor-pointer"
                              aria-label="Seleccionar requerimiento"
                              title={
                                isPartial
                                  ? `${entry.articulos.length} ítem(s) seleccionados · clic para incluir todos`
                                  : undefined
                              }
                            />
                          </label>
                        </td>
                        {visibleColumns.map((col) => {
                          const colLower = col.toLowerCase()
                          const isReqNumCol =
                            colLower === 'num_requeri' || colLower === 'nro_requerimiento'
                          const isNum = isNumericItemColumn(col)
                          return (
                            <td
                              key={col}
                              className={`px-2 @2xl:px-3 py-2 @2xl:py-2.5 text-neutral-700 ${getCellClass(wrapColumns.has(col))} ${
                                isNum ? 'text-right tabular-nums' : ''
                              }`}
                            >
                              {isReqNumCol ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDetalleReq({
                                      ...toCotizacionReq(row),
                                      razon_social: row.razon_social ?? row.RAZON_SOCIAL ?? '',
                                      sede: row.sede ?? row.SEDE ?? '',
                                    })
                                  }
                                  className="font-semibold text-brand-red underline underline-offset-2 decoration-brand-red/40 hover:decoration-brand-red hover:text-brand-red-dark transition-colors cursor-pointer"
                                >
                                  {row[col] ?? '—'}
                                </button>
                              ) : (
                                renderCell(col, row[col], wrapColumns.has(col))
                              )}
                            </td>
                          )
                        })}
                      </tr>
                      {isExpanded && (
                        <tr className="bg-neutral-50/70">
                          <td colSpan={tableColSpan} className="pl-20 pr-4 py-3">
                            <RequerimientoItemsPanel
                              status={itemsState?.status}
                              items={itemsState?.items}
                              error={itemsState?.error}
                              selectedCodes={selectedCodes}
                              wholeSelected={isChecked}
                              onToggleItem={(code) => toggleItemSelection(row, code)}
                              onRetry={() => loadItems(row, { force: true })}
                            />
                          </td>
                        </tr>
                      )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <TablePagination
              page={safePage}
              totalPages={totalPages}
              perPage={perPage}
              totalItems={totalItems}
              rangeFrom={rangeFrom}
              rangeTo={rangeTo}
              disabled={loading}
              onPageChange={setPage}
              onPerPageChange={(size) => {
                setPerPage(size)
                setPage(1)
              }}
            />
          </>
        )}
      </div>

      <CrearCotizacionModal
        key={`${modalOpen}-${selectedRequerimientos.length}`}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialRequerimientos={selectedRequerimientos}
        onCreated={(res) => {
          const createdId = res?.data?.id ?? res?.id
          setSuccessMsg(
            createdId
              ? `Cotización #${createdId} creada correctamente.`
              : 'Cotización creada correctamente.',
          )
          setSelectedReqMap({})
        }}
      />

      <RequerimientoDetalleModal
        key={
          detalleReq
            ? `${detalleReq.empresa_db}-${detalleReq.ano_periodo}-${detalleReq.cod_periodo}-${detalleReq.num_requeri}`
            : 'closed'
        }
        req={detalleReq}
        isSelected={
          activeReqKey
            ? Boolean(selectedReqMap[activeReqKey]) &&
              !Array.isArray(selectedReqMap[activeReqKey].articulos)
            : false
        }
        onToggleSelect={() => {
          if (detalleReq) toggleRowSelection(detalleReq)
        }}
        onClose={() => setDetalleReq(null)}
      />
    </section>
  )
}
