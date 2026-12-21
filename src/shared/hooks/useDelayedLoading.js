import { useEffect, useRef, useState } from 'react'

/**
 * Evita parpadeos de skeleton en cargas rápidas aplicando un retraso inicial
 * y un tiempo mínimo de visualización una vez mostrado.
 */
export function useDelayedLoading(loading, { delayMs = 150, minDurationMs = 300 } = {}) {
  const [showSkeleton, setShowSkeleton] = useState(false)
  const shownAtRef = useRef(0)

  useEffect(() => {
    let timerId

    if (loading) {
      timerId = setTimeout(() => {
        shownAtRef.current = Date.now()
        setShowSkeleton(true)
      }, delayMs)
    } else {
      const elapsed = shownAtRef.current ? Date.now() - shownAtRef.current : minDurationMs
      const remaining = Math.max(0, minDurationMs - elapsed)

      timerId = setTimeout(() => {
        shownAtRef.current = 0
        setShowSkeleton(false)
      }, remaining)
    }

    return () => {
      if (timerId) clearTimeout(timerId)
    }
  }, [loading, delayMs, minDurationMs])

  return showSkeleton
}
