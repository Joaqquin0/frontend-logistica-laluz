import { useEffect, useState, useCallback, useMemo } from 'react'
import { requerimientosService } from '@/modules/requerimientos/services/requerimientosService'
import { RequerimientoDetalleModal } from '@/modules/requerimientos/components/RequerimientoDetalleModal'
import { CrearCotizacionModal } from '@/modules/cotizaciones/components/CrearCotizacionModal'
import { EmpresaChips } from '@/shared/components/EmpresaChips'
import { TablePagination } from '@/shared/components/TablePagination'
import { SkeletonTable } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'
import {
  countByEmpresa,
  extractList,
  formatCellValue,
  formatColumnLabel,
  getCurrentMonthRange,
  getVisibleColumns,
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

export function RequerimientosPage() {
  const [defaultRange] = useState(getCurrentMonthRange)
  const [empresaDb, setEmpresaDb] = useState('')
  const [estado, setEstado] = useState('')
  const [desde, setDesde] = useState(defaultRange.desde)
  const [hasta, setHasta] = useState(defaultRange.hasta)
  const [buscar, setBuscar] = useState('')
  const [debouncedBuscar, setDebouncedBuscar] = useState('')

  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [selectedReqMap, setSelectedReqMap] = useState({})
  const [modalOpen, setModalOpen] = useState(false)
  const [detalleReq, setDetalleReq] = useState(null)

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
    return requerimientosService.getRequerimientos(params)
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
        setError(err.message || 'Error al consultar requerimientos.')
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
  const totalItems = filteredItems.length
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = useMemo(
    () => filteredItems.slice((safePage - 1) * perPage, safePage * perPage),
    [filteredItems, safePage, perPage],
  )
  const rangeFrom = totalItems === 0 ? 0 : (safePage - 1) * perPage + 1
  const rangeTo = Math.min(safePage * perPage, totalItems)
  const selectedRequerimientos = useMemo(() => Object.values(selectedReqMap), [selectedReqMap])

  function updateFilter(setter, value) {
    setLoading(true)
    setError('')
    setPage(1)
    setter(value)
  }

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
          className="px-4 py-2.5 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark transition-colors cursor-pointer shrink-0"
        >
          {selectedRequerimientos.length > 0
            ? `Crear cotización (${selectedRequerimientos.length})`
            : '+ Nueva cotización'}
        </button>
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
                    <th className="px-4 py-3 w-10">
                      <span className="sr-only">Seleccionar</span>
                    </th>
                    {visibleColumns.map((col) => (
                      <th key={col} className="px-4 py-3 font-semibold whitespace-nowrap">
                        {formatColumnLabel(col)}
                      </th>
                    ))}
                    <th className="px-4 py-3 font-semibold whitespace-nowrap text-right">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {paginatedItems.map((row, idx) => {
                    const reqKey = getReqKey(row)
                    const isChecked = Boolean(selectedReqMap[reqKey])
                    return (
                      <tr
                        key={`${reqKey}-${idx}`}
                        className={`hover:bg-neutral-50 ${isChecked ? 'bg-brand-red/5' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleRowSelection(row)}
                            className="rounded border-neutral-300 accent-brand-red cursor-pointer"
                            aria-label="Seleccionar requerimiento"
                          />
                        </td>
                        {visibleColumns.map((col) => (
                          <td key={col} className="px-4 py-3 text-neutral-700 whitespace-nowrap">
                            {formatCellValue(col, row[col])}
                          </td>
                        ))}
                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          <button
                            type="button"
                            onClick={() => setDetalleReq(toCotizacionReq(row))}
                            className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-neutral-100 text-neutral-700 hover:bg-brand-red hover:text-white transition-colors cursor-pointer"
                          >
                            Ver ítems
                          </button>
                        </td>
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
        onClose={() => setDetalleReq(null)}
      />
    </section>
  )
}
