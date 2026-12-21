import { Skeleton } from '@/shared/components/skeleton/Skeleton'

export function SkeletonListItem({ showAvatar = true }) {
  return (
    <div className="flex items-center gap-3 py-3">
      {showAvatar && <Skeleton variant="circle" className="h-10 w-10 shrink-0" />}
      <div className="flex-1 space-y-2">
        <Skeleton variant="text" className="h-3.5 w-3/4" />
        <Skeleton variant="text" className="h-3 w-1/2" />
      </div>
    </div>
  )
}

export function SkeletonList({ count = 4, showAvatar = true, className = '' }) {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={`divide-y divide-neutral-100 ${className}`.trim()}
    >
      <span className="sr-only">Cargando listado...</span>
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonListItem key={idx} showAvatar={showAvatar} />
      ))}
    </div>
  )
}
