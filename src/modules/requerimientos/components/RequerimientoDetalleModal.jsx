import { useEffect, useState, useMemo } from 'react'
import { requerimientosService } from '@/modules/requerimientos/services/requerimientosService'
import { Skeleton, SkeletonTable } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'

const HIDDEN_COLUMNS = new Set(['empresa_db'])

const COLUMN_LABELS = {
  cod_articulo: 'Código',
  des_articulo: 'Artículo',
  descripcion: 'Descripción',
  unidad: 'Unidad',
  cantidad: 'Cantidad',
  ultimo_precio: 'Últ. precio (c/IGV)',
  observacion: 'Observación',
  stock: 'Stock',
}

function formatCol(key) {
  const lower = key.toLowerCase()
  if (COLUMN_LABELS[lower]) return COLUMN_LABELS[lower]
  const clean = key.replace(/_/g, ' ').toLowerCase()
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

function normalizeDetalle(response) {
  const root = response?.data ?? response ?? {}
  const cabecera = root.cabecera ?? root.requerimiento ?? root
  const items = root.items ?? root.detalle ?? cabecera.items ?? []
  return {
    cabecera,
    items: Array.isArray(items) ? items : [],
  }
}

export function RequerimientoDetalleModal({ req, isSelected = false, onToggleSelect, onClose }) {
  const [detalle, setDetalle] = useState(null)
  const [loading, setLoading] = useState(Boolean(req))
  const [error, setError] = useState('')
  const showSkeleton = useDelayedLoading(loading, { delayMs: 100, minDurationMs: 250 }) && !error

  useEffect(() => {
    if (!req) return
    let active = true

    requerimientosService
      .getRequerimientoDetalle(req.empresa_db, req.ano_periodo, req.cod_periodo, req.num_requeri)
      .then((response) => {
        if (!active) return
        setDetalle(normalizeDetalle(response))
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setDetalle(null)
        setError(err.message || 'No se pudieron cargar los ítems del requerimiento.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [req])

  useEffect(() => {
    if (!req) return
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [req, onClose])

  const columns = useMemo(() => {
    const list = detalle?.items ?? []
    if (list.length === 0) return []
    return Object.keys(list[0])
      .filter((col) => !HIDDEN_COLUMNS.has(col.toLowerCase()))
      .slice(0, 7)
  }, [detalle])

  if (!req) return null

  const cabecera = detalle?.cabecera ?? {}
  const items = detalle?.items ?? []
  const razonSocial = cabecera.razon_social ?? req.razon_social ?? req.empresa_db
  const sede = cabecera.sede ?? req.sede ?? ''

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle requerimiento ${req.num_requeri}`}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-neutral-200 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-lg font-bold text-neutral-900">
              Requerimiento N° {req.num_requeri}
            </h2>
            <p className="text-xs text-brand-gray truncate">
              {razonSocial}
              {sede ? ` · ${sede}` : ''} · {req.ano_periodo}-{req.cod_periodo}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-700 text-2xl leading-none px-1.5 cursor-pointer shrink-0"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {error && (
            <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
              {error}
            </div>
          )}

          {showSkeleton ? (
            <div className="space-y-5" aria-busy="true" aria-live="polite">
              <span className="sr-only">Cargando detalle del requerimiento...</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-neutral-50 border border-neutral-200 rounded-xl p-4">
                <div className="space-y-1.5">
                  <Skeleton variant="text" className="h-3 w-20" />
                  <Skeleton variant="text" className="h-4 w-4/5" />
                </div>
                <div className="space-y-1.5">
                  <Skeleton variant="text" className="h-3 w-12" />
                  <Skeleton variant="text" className="h-4 w-3/4" />
                </div>
                <div className="space-y-1.5">
                  <Skeleton variant="text" className="h-3 w-24" />
                  <Skeleton variant="text" className="h-4 w-20" />
                </div>
                <div className="space-y-1.5">
                  <Skeleton variant="text" className="h-3 w-12" />
                  <Skeleton variant="text" className="h-4 w-10" />
                </div>
              </div>
              <div className="rounded-xl border border-neutral-200 overflow-hidden">
                <SkeletonTable rows={5} columns={6} />
              </div>
            </div>
          ) : detalle ? (
            <div className="space-y-5 animate-fade-in">
              <div className="grid grid-cols-2 gap-4 bg-neutral-50 border border-neutral-200 rounded-xl p-4 text-sm">
                <div>
                  <p className="text-xs text-brand-gray uppercase">Empresa</p>
                  <p className="font-medium text-neutral-900">{razonSocial || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-brand-gray uppercase">Sede</p>
                  <p className="font-medium text-neutral-900">{sede || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-brand-gray uppercase">Año / Periodo</p>
                  <p className="font-medium text-neutral-900">
                    {cabecera.ano_periodo ?? req.ano_periodo} /{' '}
                    {cabecera.cod_periodo ?? req.cod_periodo}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-brand-gray uppercase">Ítems</p>
                  <p className="font-medium text-neutral-900">{items.length}</p>
                </div>
              </div>

              <div className="rounded-xl border border-neutral-200 overflow-hidden">
                {items.length === 0 ? (
                  <div className="p-8 text-center text-sm text-brand-gray">
                    Este requerimiento no contiene ítems.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase text-brand-gray">
                        <tr>
                          {columns.map((col) => (
                            <th key={col} className="px-4 py-3 font-semibold whitespace-nowrap">
                              {formatCol(col)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {items.map((item, idx) => (
                          <tr key={item.cod_articulo ?? item.id ?? idx} className="hover:bg-neutral-50">
                            {columns.map((col) => (
                              <td key={col} className="px-4 py-2.5 text-neutral-700 whitespace-nowrap">
                                {item[col] === null || item[col] === undefined || item[col] === ''
                                  ? '—'
                                  : typeof item[col] === 'object'
                                    ? JSON.stringify(item[col])
                                    : String(item[col])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="px-6 py-3 border-t border-neutral-200 bg-neutral-50 flex items-center justify-between gap-3 shrink-0">
          {onToggleSelect ? (
            <button
              type="button"
              onClick={onToggleSelect}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                isSelected
                  ? 'border border-brand-red/40 bg-brand-red/10 text-brand-red hover:bg-brand-red/20'
                  : 'bg-brand-red text-white hover:bg-brand-red-dark'
              }`}
            >
              {isSelected ? 'Quitar de la selección' : 'Seleccionar este requerimiento'}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
