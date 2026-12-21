import { PAGE_SIZE_OPTIONS } from '@/shared/utils/hisTable'

export function TablePagination({
  page,
  totalPages,
  perPage,
  totalItems,
  rangeFrom,
  rangeTo,
  disabled = false,
  onPageChange,
  onPerPageChange,
}) {
  return (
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
            onChange={(e) => onPerPageChange(Number(e.target.value))}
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
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1 || disabled}
          className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-700 hover:border-brand-red hover:text-brand-red disabled:opacity-40 disabled:hover:border-neutral-300 disabled:hover:text-neutral-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          Anterior
        </button>
        <span className="text-xs text-brand-gray px-1">
          Página <span className="font-semibold text-neutral-700">{page}</span> de{' '}
          <span className="font-semibold text-neutral-700">{totalPages}</span>
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages || disabled}
          className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-700 hover:border-brand-red hover:text-brand-red disabled:opacity-40 disabled:hover:border-neutral-300 disabled:hover:text-neutral-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          Siguiente
        </button>
      </div>
    </div>
  )
}
