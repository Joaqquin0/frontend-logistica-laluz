import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'
import { CrearCotizacionModal } from '@/modules/cotizaciones/components/CrearCotizacionModal'
import { TablePagination } from '@/shared/components/TablePagination'
import { SkeletonTable } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'
import {
  extractList,
  formatColumnLabel,
  getCellClass,
  getVisibleColumns,
  getWrapColumns,
  renderCell,
} from '@/shared/utils/hisTable'

const ESTADOS_COT = [
  { value: '', label: 'Todos' },
  { value: 'borrador', label: 'Borrador' },
  { value: 'en_cotizacion', label: 'En cotización' },
  { value: 'adjudicada', label: 'Adjudicada' },
  { value: 'vencido', label: 'Vencido' },
  { value: 'anulada', label: 'Anulada' },
]

function parseFechaLimite(raw) {
  if (!raw) return null
  const match = String(raw).trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  return `${match[1]}-${match[2]}-${match[3]}`
}

function getTodayIso() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function isCotizacionVencida(row, todayIso) {
  const est = String(row?.estado ?? '').trim().toLowerCase()
  if (est === 'anulada' || est === 'adjudicada') return false
  const fecha = parseFechaLimite(row?.fecha_limite)
  if (!fecha) return false
  return fecha < todayIso
}

export function CotizacionesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const validEstados = new Set(['borrador', 'en_cotizacion', 'adjudicada', 'vencido', 'anulada'])
  const initialEstado = validEstados.has(searchParams.get('estado')) ? searchParams.get('estado') : ''
  const [estado, setEstado] = useState(initialEstado)
  const [buscar, setBuscar] = useState('')
  const [debouncedBuscar, setDebouncedBuscar] = useState('')

  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [serverPagination, setServerPagination] = useState(null)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [modalOpen, setModalOpen] = useState(false)

  const showSkeleton = useDelayedLoading(loading, { delayMs: 100, minDurationMs: 300 }) && !error

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedBuscar(buscar), 350)
    return () => clearTimeout(timer)
  }, [buscar])

  const isVencidoFilter = estado === 'vencido'

  const fetchList = useCallback(async () => {
    if (isVencidoFilter) {
      const baseParams = { per_page: 100 }
      if (debouncedBuscar.trim()) baseParams.buscar = debouncedBuscar.trim()
      const first = await cotizacionesService.getAll({ ...baseParams, page: 1 })
      const all = [...extractList(first)]
      const lastPage = Math.min(Number(first?.last_page ?? 1), 10)
      for (let p = 2; p <= lastPage; p += 1) {
        const next = await cotizacionesService.getAll({ ...baseParams, page: p })
        all.push(...extractList(next))
      }
      return { data: all }
    }

    const params = { page, per_page: perPage }
    if (estado) params.estado = estado
    if (debouncedBuscar.trim()) params.buscar = debouncedBuscar.trim()
    return cotizacionesService.getAll(params)
  }, [estado, isVencidoFilter, debouncedBuscar, page, perPage])

  useEffect(() => {
    let active = true

    fetchList()
      .then((res) => {
        if (!active) return
        const rawList = extractList(res)
        if (isVencidoFilter) {
          const todayIso = getTodayIso()
          const filtered = rawList.filter((row) => isCotizacionVencida(row, todayIso))
          setItems(filtered)
          setServerPagination(null)
        } else {
          setItems(rawList)
          if (typeof res?.total === 'number') {
            setServerPagination({
              lastPage: res.last_page ?? 1,
              total: res.total,
              from: res.from ?? (rawList.length > 0 ? 1 : 0),
              to: res.to ?? rawList.length,
            })
          } else {
            setServerPagination(null)
          }
        }
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setItems([])
        setServerPagination(null)
        setError(err.message || 'Error al consultar cotizaciones.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchList, isVencidoFilter, reloadKey])

  const visibleColumns = useMemo(
    () => getVisibleColumns(items).filter((col) => col.toLowerCase() !== 'id'),
    [items],
  )
  const wrapColumns = useMemo(() => getWrapColumns(items, visibleColumns), [items, visibleColumns])
  const totalItems = isVencidoFilter ? items.length : (serverPagination?.total ?? items.length)
  const totalPages = Math.max(
    1,
    isVencidoFilter ? Math.ceil(items.length / perPage) : (serverPagination?.lastPage ?? 1),
  )
  const safePage = Math.min(page, totalPages)
  const displayItems = useMemo(() => {
    if (!isVencidoFilter) return items
    const start = (safePage - 1) * perPage
    return items.slice(start, start + perPage)
  }, [isVencidoFilter, items, safePage, perPage])
  const rangeFrom =
    totalItems === 0
      ? 0
      : isVencidoFilter
        ? (safePage - 1) * perPage + 1
        : (serverPagination?.from ?? 1)
  const rangeTo =
    totalItems === 0
      ? 0
      : isVencidoFilter
        ? Math.min(safePage * perPage, totalItems)
        : (serverPagination?.to ?? items.length)

  function triggerReload() {
    setLoading(true)
    setError('')
    setReloadKey((k) => k + 1)
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Cotizaciones</h1>
          <p className="text-sm text-brand-gray">
            Cotizaciones del portal generadas a partir de requerimientos.
          </p>
        </div>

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
        <div className="space-y-1">
          <label htmlFor="cot-estado" className="block text-xs font-medium text-brand-gray">
            Estado
          </label>
          <select
            id="cot-estado"
            value={estado}
            onChange={(e) => {
              setLoading(true)
              setError('')
              setPage(1)
              setEstado(e.target.value)
            }}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          >
            {ESTADOS_COT.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-52 space-y-1">
          <label htmlFor="cot-buscar" className="block text-xs font-medium text-brand-gray">
            Buscar
          </label>
          <input
            id="cot-buscar"
            type="text"
            value={buscar}
            onChange={(e) => {
              setLoading(true)
              setError('')
              setPage(1)
              setBuscar(e.target.value)
            }}
            placeholder="Código o título..."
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

      <div className="bg-white rounded-xl border border-neutral-200 shadow-xs overflow-hidden">
        {showSkeleton ? (
          <SkeletonTable rows={Math.min(perPage, 8)} columns={5} />
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-gray animate-fade-in">
            No hay registros para los filtros seleccionados.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto animate-fade-in">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase text-brand-gray">
                  <tr>
                    {visibleColumns.map((col) => (
                      <th key={col} className="px-4 py-3 font-semibold whitespace-nowrap">
                        {formatColumnLabel(col)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {displayItems.map((row, idx) => {
                    const hasId = row.id !== undefined && row.id !== null
                    return (
                      <tr
                        key={row.id ?? idx}
                        onClick={hasId ? () => navigate(`/cotizaciones/${row.id}`) : undefined}
                        className={
                          hasId
                            ? 'hover:bg-brand-red/8 cursor-pointer transition-colors'
                            : 'hover:bg-neutral-50'
                        }
                        title={hasId ? 'Clic para ver detalle de la cotización' : undefined}
                      >
                        {visibleColumns.map((col) => (
                          <td
                            key={col}
                            className={`px-3 py-2.5 text-neutral-700 ${getCellClass(wrapColumns.has(col))}`}
                          >
                            {renderCell(col, row[col], wrapColumns.has(col))}
                          </td>
                        ))}
                      </tr>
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
              onPageChange={(nextPage) => {
                setLoading(true)
                setPage(nextPage)
              }}
              onPerPageChange={(size) => {
                setLoading(true)
                setPerPage(size)
                setPage(1)
              }}
            />
          </>
        )}
      </div>

      <CrearCotizacionModal
        key={String(modalOpen)}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(res) => {
          const createdId = res?.data?.id ?? res?.id
          setSuccessMsg(
            createdId
              ? `Cotización #${createdId} creada correctamente.`
              : 'Cotización creada correctamente.',
          )
          triggerReload()
        }}
      />
    </section>
  )
}
