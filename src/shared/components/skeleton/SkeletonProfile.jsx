import { Skeleton } from '@/shared/components/skeleton/Skeleton'

export function SkeletonProfile({ className = '' }) {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={`bg-white rounded-xl border border-neutral-200 p-6 space-y-6 ${className}`.trim()}
    >
      <span className="sr-only">Cargando detalle...</span>
      <div className="flex items-center gap-4">
        <Skeleton variant="circle" className="h-14 w-14 shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton variant="text" className="h-5 w-48" />
          <Skeleton variant="text" className="h-3.5 w-32" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-100">
        <div className="space-y-2">
          <Skeleton variant="text" className="h-3 w-24" />
          <Skeleton variant="text" className="h-4 w-4/5" />
        </div>
        <div className="space-y-2">
          <Skeleton variant="text" className="h-3 w-28" />
          <Skeleton variant="text" className="h-4 w-3/5" />
        </div>
      </div>
    </div>
  )
}
