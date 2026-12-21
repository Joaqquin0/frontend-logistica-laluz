import { Skeleton } from '@/shared/components/skeleton/Skeleton'

const CELL_WIDTHS = ['w-3/4', 'w-5/6', 'w-2/3', 'w-1/2', 'w-4/5', 'w-3/5']

export function SkeletonTable({ rows = 5, columns = 5, className = '' }) {
  const rowList = Array.from({ length: rows })
  const colList = Array.from({ length: columns })

  return (
    <div aria-busy="true" aria-live="polite" className={`overflow-x-auto ${className}`.trim()}>
      <span className="sr-only">Cargando tabla...</span>
      <table className="w-full text-left text-sm">
        <thead className="bg-neutral-50 border-b border-neutral-200">
          <tr>
            {colList.map((_, colIdx) => (
              <th key={colIdx} className="px-4 py-3">
                <Skeleton
                  variant="text"
                  className={`h-3 ${CELL_WIDTHS[(colIdx + 1) % CELL_WIDTHS.length]}`}
                />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {rowList.map((_, rowIdx) => (
            <tr key={rowIdx}>
              {colList.map((__, colIdx) => (
                <td key={colIdx} className="px-4 py-3.5">
                  <Skeleton
                    variant="text"
                    className={`h-3.5 ${CELL_WIDTHS[(rowIdx + colIdx) % CELL_WIDTHS.length]}`}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
