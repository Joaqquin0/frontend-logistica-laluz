import { useMemo } from 'react'
import { Skeleton } from '@/shared/components/skeleton'
import {
  formatItemColumn,
  getItemCode,
  getItemColumns,
} from '@/modules/requerimientos/utils/requerimientoItems'
import { getCellClass, getWrapColumns, renderCell } from '@/shared/utils/hisTable'

/**
 * Ítems de un requerimiento, desplegados bajo su fila, con casillas para elegir
 * cuáles entran en la cotización.
 *
 * - `selectedCodes`: códigos de artículo elegidos.
 * - `wholeSelected`: el requerimiento va completo (sin filtro de artículos).
 */
export function RequerimientoItemsPanel({
  status,
  items = [],
  error = '',
  selectedCodes,
  wholeSelected = false,
  onToggleItem,
  onSelectAll,
  onClearAll,
  onRetry,
}) {
  const columns = useMemo(() => getItemColumns(items, 6), [items])
  const wrapColumns = useMemo(() => getWrapColumns(items, columns), [items, columns])

  if (status === 'loading' || !status) {
    return (
      <div className="space-y-2 py-1" aria-busy="true">
        <span className="sr-only">Cargando ítems del requerimiento...</span>
        <Skeleton variant="text" className="h-4 w-1/3" />
        <Skeleton variant="text" className="h-4 w-1/2" />
        <Skeleton variant="text" className="h-4 w-2/5" />
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="flex items-center gap-3 text-sm text-brand-red">
        <span>{error || 'No se pudieron cargar los ítems del requerimiento.'}</span>
        <button
          type="button"
          onClick={onRetry}
          className="font-semibold underline cursor-pointer"
        >
          Reintentar
        </button>
      </div>
    )
  }

  if (items.length === 0) {
    return <p className="text-sm text-brand-gray">Este requerimiento no contiene ítems.</p>
  }

  const selectedCount = items.filter((item) => {
    const code = getItemCode(item)
    return code ? selectedCodes.has(code) : wholeSelected
  }).length

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-brand-gray">
          {selectedCount} de {items.length} ítems seleccionados
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onSelectAll}
            className="font-medium text-brand-red hover:underline cursor-pointer"
          >
            Seleccionar todos
          </button>
          <button
            type="button"
            onClick={onClearAll}
            disabled={selectedCount === 0}
            className="font-medium text-neutral-600 hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
          >
            Quitar todos
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-neutral-50 border-b border-neutral-200 uppercase text-brand-gray">
            <tr>
              <th className="w-10 p-0">
                <span className="sr-only">Seleccionar ítem</span>
              </th>
              {columns.map((col) => (
                <th key={col} className="px-3 py-2 font-semibold whitespace-nowrap">
                  {formatItemColumn(col)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {items.map((item, idx) => {
              const code = getItemCode(item)
              const checked = code ? selectedCodes.has(code) : wholeSelected
              return (
                <tr
                  key={`${code || 'sin-codigo'}-${idx}`}
                  className={checked ? 'bg-brand-red/5' : 'hover:bg-neutral-50'}
                >
                  <td className="p-0 w-10">
                    <label
                      className={`flex items-center justify-center w-10 h-9 ${
                        code ? 'cursor-pointer' : 'cursor-not-allowed'
                      }`}
                      title={code ? undefined : 'Ítem sin código de artículo: solo entra con el requerimiento completo'}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!code}
                        onChange={() => onToggleItem(code)}
                        className="w-4 h-4 rounded border-neutral-300 accent-brand-red cursor-pointer disabled:cursor-not-allowed"
                        aria-label={`Seleccionar ítem ${code || idx + 1}`}
                      />
                    </label>
                  </td>
                  {columns.map((col) => (
                    <td
                      key={col}
                      className={`px-3 py-2 text-neutral-700 ${getCellClass(wrapColumns.has(col))}`}
                    >
                      {renderCell(col, item[col], wrapColumns.has(col))}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
