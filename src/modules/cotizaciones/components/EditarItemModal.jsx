import { useState } from 'react'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'

function renderOrigenDetalle(item) {
  const origenes = item?.origenes ?? item?.origen ?? item?.requerimientos ?? null
  if (!origenes) return <p className="text-xs text-brand-gray">Sin origen registrado.</p>
  if (typeof origenes === 'string') return <p className="text-xs text-neutral-700">{origenes}</p>
  if (Array.isArray(origenes)) {
    if (origenes.length === 0) {
      return <p className="text-xs text-brand-gray">Sin origen registrado.</p>
    }
    return (
      <div className="space-y-1.5">
        {origenes.map((o, idx) => (
          <div
            key={idx}
            className="text-xs text-neutral-700 bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2"
          >
            <span className="font-semibold text-neutral-900">
              {o.razon_social ?? o.empresa_db ?? '—'}
            </span>
            {o.num_requeri ? ` · Req. ${o.num_requeri}` : ''}
            {o.cod_articulo ? ` (${o.cod_articulo})` : ''}
            {o.cantidad !== undefined ? ` — Cant: ${o.cantidad}` : ''}
          </div>
        ))}
      </div>
    )
  }
  return <pre className="text-xs text-neutral-700 overflow-x-auto">{JSON.stringify(origenes, null, 2)}</pre>
}

export function EditarItemModal({
  item,
  cotizacionId,
  canEdit = true,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [mode, setMode] = useState('view')
  const [descripcion, setDescripcion] = useState(String(item?.descripcion ?? ''))
  const [unidad, setUnidad] = useState(String(item?.unidad ?? ''))
  const [cantidad, setCantidad] = useState(
    item?.cantidad !== undefined && item?.cantidad !== null ? String(item.cantidad) : '',
  )

  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [error, setError] = useState('')

  if (!item) return null

  const busy = submitting || deleting

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!descripcion.trim()) {
      setError('La descripción es obligatoria.')
      return
    }

    const parsedCantidad = Number(cantidad)
    if (!Number.isFinite(parsedCantidad) || parsedCantidad <= 0) {
      setError('La cantidad debe ser un número mayor a 0.')
      return
    }

    setSubmitting(true)
    try {
      await cotizacionesService.actualizarItem(cotizacionId, item.id, {
        descripcion: descripcion.trim(),
        unidad: unidad.trim(),
        cantidad: parsedCantidad,
      })
      onUpdated?.(item.id)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el ítem.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    setError('')
    try {
      await cotizacionesService.eliminarItem(cotizacionId, item.id)
      onDeleted?.(item.id)
      onClose()
    } catch (err) {
      setConfirmingDelete(false)
      setError(err.message || 'No se pudo eliminar el ítem.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">
              Ítem #{item.orden ?? item.id}
            </h2>
            <p className="text-xs text-brand-gray">
              {mode === 'edit' ? 'Edita los datos del ítem.' : 'Detalle del ítem en la cotización.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="text-neutral-400 hover:text-neutral-700 text-xl leading-none px-2 cursor-pointer disabled:opacity-40"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        {mode === 'view' ? (
          <>
            <div className="p-6 space-y-5 overflow-y-auto">
              {error && (
                <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
                  {error}
                </div>
              )}

              <div>
                <p className="text-[11px] font-semibold uppercase text-brand-gray">Descripción</p>
                <p className="mt-1 text-sm font-medium text-neutral-900">
                  {item.descripcion ?? '—'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-3 border-t border-neutral-100 text-sm">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-brand-gray">Unidad</p>
                  <p className="mt-1 font-medium text-neutral-800">{item.unidad ?? '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-brand-gray">Cantidad</p>
                  <p className="mt-1 font-medium text-neutral-800">{item.cantidad ?? '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-brand-gray">Últ. precio</p>
                  <p className="mt-1 font-medium text-neutral-800">{item.ultimo_precio ?? '—'}</p>
                </div>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-neutral-100">
                <p className="text-[11px] font-semibold uppercase text-brand-gray">Origen</p>
                {renderOrigenDetalle(item)}
              </div>

              {confirmingDelete && (
                <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-xs font-medium text-brand-red">
                    ¿Confirmas eliminar este ítem de la cotización?
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      disabled={deleting}
                      className="px-2.5 py-1 rounded border border-neutral-300 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer disabled:opacity-50"
                    >
                      No
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={deleting}
                      className="px-2.5 py-1 rounded bg-brand-red text-white text-xs font-semibold hover:bg-brand-red-dark cursor-pointer disabled:opacity-50"
                    >
                      {deleting ? 'Eliminando...' : 'Sí, eliminar'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-neutral-200 bg-neutral-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
              {canEdit && !confirmingDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError('')
                      setMode('edit')
                    }}
                    disabled={busy}
                    className="px-3.5 py-2 rounded-lg bg-brand-red text-white text-xs font-semibold hover:bg-brand-red-dark cursor-pointer disabled:opacity-50"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    disabled={busy}
                    className="px-3.5 py-2 rounded-lg border border-brand-red/40 bg-white text-xs font-medium text-brand-red hover:bg-brand-red hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Eliminar
                  </button>
                </div>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer disabled:opacity-50"
              >
                Cerrar
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
            {error && (
              <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
                {error}
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="item-descripcion" className="block text-xs font-medium text-neutral-700">
                Descripción *
              </label>
              <input
                id="item-descripcion"
                type="text"
                required
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="item-unidad" className="block text-xs font-medium text-neutral-700">
                  Unidad
                </label>
                <input
                  id="item-unidad"
                  type="text"
                  value={unidad}
                  onChange={(e) => setUnidad(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="item-cantidad" className="block text-xs font-medium text-neutral-700">
                  Cantidad *
                </label>
                <input
                  id="item-cantidad"
                  type="number"
                  min="0.01"
                  step="any"
                  required
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setError('')
                  setMode('view')
                }}
                disabled={busy}
                className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
