import { useMemo } from 'react'
import { Skeleton } from '@/shared/components/skeleton'
import {
  formatItemColumn,
  formatPrice,
  formatQuantityWithUnit,
  getItemCode,
  getItemColumns,
  isNumericItemColumn,
  isPriceColumn,
  isQuantityColumn,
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
      <div className="text-xs text-brand-gray">
        {selectedCount} de {items.length} ítems seleccionados
      </div>

      <div className="@container rounded-lg border border-neutral-200 bg-white max-h-96 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 z-10 bg-neutral-50 shadow-[inset_0_-1px_0_#e5e5e5] uppercase text-brand-gray">
            <tr>
              <th className="w-10 p-0">
                <span className="sr-only">Seleccionar ítem</span>
              </th>
              {columns.map((col) => (
                <th
                  key={col}
                  className={`px-2 @2xl:px-3 py-2 font-semibold whitespace-nowrap ${
                    isNumericItemColumn(col) ? 'text-right' : ''
                  }`}
                >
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
                  {columns.map((col) => {
                    const isNum = isNumericItemColumn(col)
                    const content = isPriceColumn(col)
                      ? formatPrice(item[col])
                      : isQuantityColumn(col)
                        ? formatQuantityWithUnit(item, item[col])
                        : renderCell(col, item[col], wrapColumns.has(col))
                    return (
                      <td
                        key={col}
                        className={`px-2 @2xl:px-3 py-2 text-neutral-700 ${getCellClass(wrapColumns.has(col))} ${
                          isNum ? 'text-right tabular-nums' : ''
                        }`}
                      >
                        {content}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
