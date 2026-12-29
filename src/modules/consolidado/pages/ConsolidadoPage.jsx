import { useEffect, useState, useCallback, useMemo } from 'react'
import { consolidadoService } from '@/modules/consolidado/services/consolidadoService'
import { PreciosArticuloModal } from '@/modules/consolidado/components/PreciosArticuloModal'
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

const ESTADOS_CONSOLIDADO = [
  { value: 'A', label: 'Autorizado (A)' },
  { value: 'todos', label: 'Todos' },
  { value: 'S', label: 'Sin autorizar (S)' },
  { value: 'C', label: 'Con conformidad (C)' },
  { value: 'X', label: 'Anulado (X)' },
]

export function ConsolidadoPage() {
  const [defaultRange] = useState(getCurrentMonthRange)
  const [empresaDb, setEmpresaDb] = useState('')
  const [estado, setEstado] = useState('A')
  const [desde, setDesde] = useState(defaultRange.desde)
  const [hasta, setHasta] = useState(defaultRange.hasta)
  const [buscar, setBuscar] = useState('')
  const [debouncedBuscar, setDebouncedBuscar] = useState('')

  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)

  const [items, setItems] = useState([])
  const [selectedItem, setSelectedItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const showSkeleton = useDelayedLoading(loading, { delayMs: 100, minDurationMs: 300 }) && !error

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedBuscar(buscar), 350)
    return () => clearTimeout(timer)
  }, [buscar])

  const fetchList = useCallback(async () => {
    const params = {}
    if (desde) params.desde = desde
    if (hasta) params.hasta = hasta
    if (estado) params.estado = estado
    if (debouncedBuscar.trim()) params.buscar = debouncedBuscar.trim()
    return consolidadoService.getConsolidado(params)
  }, [desde, hasta, estado, debouncedBuscar])

  useEffect(() => {
    let active = true

    fetchList()
      .then((res) => {
        if (!active) return
        setItems(extractList(res))
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setItems([])
        setError(err.message || 'Error al consultar el consolidado.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchList, reloadKey])

  const empresaCounts = useMemo(() => countByEmpresa(items), [items])
  const filteredItems = useMemo(() => {
    if (!empresaDb) return items
    return items.filter((row) => (row.empresa_db ?? row.EMPRESA_DB ?? '') === empresaDb)
  }, [items, empresaDb])

  const visibleColumns = useMemo(() => getVisibleColumns(filteredItems), [filteredItems])
  const wrapColumns = useMemo(
    () => getWrapColumns(filteredItems, visibleColumns),
    [filteredItems, visibleColumns],
  )
  const totalItems = filteredItems.length
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = useMemo(
    () => filteredItems.slice((safePage - 1) * perPage, safePage * perPage),
    [filteredItems, safePage, perPage],
  )
  const rangeFrom = totalItems === 0 ? 0 : (safePage - 1) * perPage + 1
  const rangeTo = Math.min(safePage * perPage, totalItems)

  function updateFilter(setter, value) {
    setLoading(true)
    setError('')
    setPage(1)
    setter(value)
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Consolidado</h1>
        <p className="text-sm text-brand-gray">
          Artículos agrupados por empresa (razón social). Haz clic en una fila para ver último precio y proveedores.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <label htmlFor="cons-estado" className="block text-xs font-medium text-brand-gray">
            Estado
          </label>
          <select
            id="cons-estado"
            value={estado}
            onChange={(e) => updateFilter(setEstado, e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          >
            {ESTADOS_CONSOLIDADO.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="cons-desde" className="block text-xs font-medium text-brand-gray">
            Desde
          </label>
          <input
            id="cons-desde"
            type="date"
            value={desde}
            onChange={(e) => updateFilter(setDesde, e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="cons-hasta" className="block text-xs font-medium text-brand-gray">
            Hasta
          </label>
          <input
            id="cons-hasta"
            type="date"
            value={hasta}
            onChange={(e) => updateFilter(setHasta, e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          />
        </div>

        <div className="flex-1 min-w-52 space-y-1">
          <label htmlFor="cons-buscar" className="block text-xs font-medium text-brand-gray">
            Buscar
          </label>
          <input
            id="cons-buscar"
            type="text"
            value={buscar}
            onChange={(e) => updateFilter(setBuscar, e.target.value)}
            placeholder="Código o descripción de artículo..."
            className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setLoading(true)
            setError('')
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

      <div className="bg-white rounded-xl border border-neutral-200 shadow-xs overflow-hidden">
        {showSkeleton ? (
          <SkeletonTable rows={Math.min(perPage, 8)} columns={6} />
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
                    {visibleColumns.map((col) => (
                      <th key={col} className="px-3 py-3 font-semibold whitespace-nowrap">
                        {col.toLowerCase() === 'ultimo_precio' ? 'Precio ref. HIS' : formatColumnLabel(col)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {paginatedItems.map((row, idx) => (
                    <tr
                      key={`${row.empresa_db ?? ''}-${row.cod_articulo ?? idx}`}
                      onClick={() => setSelectedItem(row)}
                      className="hover:bg-neutral-50 cursor-pointer transition-colors"
                      title="Ver último precio y proveedores"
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
                  ))}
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

      {selectedItem && (
        <PreciosArticuloModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </section>
  )
}
