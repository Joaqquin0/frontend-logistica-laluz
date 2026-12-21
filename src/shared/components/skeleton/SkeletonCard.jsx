import { Skeleton } from '@/shared/components/skeleton/Skeleton'

const LINE_WIDTHS = ['w-full', 'w-5/6', 'w-3/5', 'w-4/5']

export function SkeletonCard({
  count = 1,
  lines = 2,
  variant = 'default',
  className = '',
}) {
  const cards = Array.from({ length: count })

  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={
        count > 1
          ? `grid grid-cols-1 md:grid-cols-3 gap-4 ${className}`.trim()
          : className
      }
    >
      <span className="sr-only">Cargando tarjetas...</span>
      {cards.map((_, idx) => {
        if (variant === 'kpi') {
          return (
            <div
              key={idx}
              className="bg-white p-5 rounded-xl border border-neutral-200 border-t-4 border-t-neutral-200 shadow-xs space-y-3"
            >
              <Skeleton variant="text" className="h-3 w-3/5" />
              <Skeleton variant="text" className="h-8 w-16" />
            </div>
          )
        }

        return (
          <div
            key={idx}
            className="bg-white p-5 rounded-xl border border-neutral-200 shadow-xs space-y-3"
          >
            <Skeleton variant="text" className="h-4 w-2/3" />
            <div className="space-y-2">
              {Array.from({ length: lines }).map((__, lineIdx) => (
                <Skeleton
                  key={lineIdx}
                  variant="text"
                  className={`h-3.5 ${LINE_WIDTHS[lineIdx % LINE_WIDTHS.length]}`}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
