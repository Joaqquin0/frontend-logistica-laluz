import { EMPRESAS } from '@/shared/utils/hisTable'

export function EmpresaChips({
  empresaDb,
  onSelect,
  showAll = true,
  totalCount = 0,
  counts = null,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {showAll && (
        <button
          type="button"
          onClick={() => onSelect('')}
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
            {totalCount}
          </span>
        </button>
      )}

      {EMPRESAS.map((emp) => {
        const isSelected = empresaDb === emp
        const count = counts ? (counts[emp] ?? 0) : null
        return (
          <button
            key={emp}
            type="button"
            onClick={() => onSelect(emp)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
              isSelected
                ? 'bg-brand-red text-white border-brand-red'
                : 'bg-white text-neutral-700 border-neutral-200 hover:border-brand-red hover:text-brand-red'
            }`}
          >
            <span>{emp}</span>
            {count !== null && (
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
  )
}
