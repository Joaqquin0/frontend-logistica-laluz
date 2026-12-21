import { useEffect, useState, useCallback, useMemo } from 'react'
import { proveedoresService } from '@/modules/proveedores/services/proveedoresService'
import { EmpresaChips } from '@/shared/components/EmpresaChips'
import { TablePagination } from '@/shared/components/TablePagination'
import { SkeletonTable } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'
import {
  extractList,
  formatCellValue,
  formatColumnLabel,
  getVisibleColumns,
} from '@/shared/utils/hisTable'

export function ProveedoresPage() {
  const [empresaDb, setEmpresaDb] = useState('BDV0004')
  const [buscar, setBuscar] = useState('')
  const [debouncedBuscar, setDebouncedBuscar] = useState('')

  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [hint, setHint] = useState('Ingresa al menos 3 caracteres para buscar proveedores.')
  const [reloadKey, setReloadKey] = useState(0)

  const showSkeleton = useDelayedLoading(loading, { delayMs: 100, minDurationMs: 300 }) && !error

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedBuscar(buscar), 350)
    return () => clearTimeout(timer)
  }, [buscar])

  const fetchList = useCallback(async () => {
    const term = debouncedBuscar.trim()
    if (term.length < 3) {
      return { skip: true, message: 'Ingresa al menos 3 caracteres para buscar proveedores.' }
    }
    return proveedoresService.getProveedores({
      buscar: term,
      empresa_db: empresaDb,
    })
  }, [debouncedBuscar, empresaDb])

  useEffect(() => {
    let active = true

    fetchList()
      .then((res) => {
        if (!active) return
        if (res?.skip) {
          setItems([])
          setHint(res.message)
          setError('')
          return
        }
        setHint('')
        setItems(extractList(res))
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setHint('')
        setItems([])
        setError(err.message || 'Error al consultar proveedores.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchList, reloadKey])

  const visibleColumns = useMemo(() => getVisibleColumns(items), [items])
  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = useMemo(
    () => items.slice((safePage - 1) * perPage, safePage * perPage),
    [items, safePage, perPage],
  )
  const rangeFrom = totalItems === 0 ? 0 : (safePage - 1) * perPage + 1
  const rangeTo = Math.min(safePage * perPage, totalItems)

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Proveedores</h1>
        <p className="text-sm text-brand-gray">
          Catálogo de proveedores consultado desde el HIS.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-52 space-y-1">
          <label htmlFor="prov-buscar" className="block text-xs font-medium text-brand-gray">
            Buscar (mín. 3 caracteres)
          </label>
          <input
            id="prov-buscar"
            type="text"
            value={buscar}
            onChange={(e) => {
              setLoading(true)
              setError('')
              setPage(1)
              setBuscar(e.target.value)
            }}
            placeholder="RUC o razón social..."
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
            setLoading(true)
            setError('')
            setPage(1)
            setEmpresaDb(val)
          }}
          showAll={false}
        />
      )}

      <div className="bg-white rounded-xl border border-neutral-200 shadow-xs overflow-hidden">
        {showSkeleton ? (
          <SkeletonTable rows={Math.min(perPage, 8)} columns={5} />
        ) : hint ? (
          <div className="p-8 text-center text-sm text-brand-gray animate-fade-in">
            {hint}
          </div>
        ) : paginatedItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-gray animate-fade-in">
            No se encontraron proveedores.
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
                  {paginatedItems.map((row, idx) => (
                    <tr key={row.ruc ?? row.id ?? idx} className="hover:bg-neutral-50">
                      {visibleColumns.map((col) => (
                        <td key={col} className="px-4 py-3 text-neutral-700 whitespace-nowrap">
                          {formatCellValue(col, row[col])}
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
    </section>
  )
}
