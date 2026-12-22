import { useState } from 'react'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'

export function EditarProveedorModal({
  proveedor,
  cotizacionId,
  canEdit = true,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [mode, setMode] = useState('view')
  const [razonSocial, setRazonSocial] = useState(String(proveedor?.razon_social ?? ''))
  const [ruc, setRuc] = useState(String(proveedor?.ruc ?? ''))
  const [codProveedorHis, setCodProveedorHis] = useState(
    String(proveedor?.cod_proveedor_his ?? ''),
  )
  const [celular, setCelular] = useState(
    String(proveedor?.celular ?? proveedor?.telefono ?? ''),
  )
  const [formaPago, setFormaPago] = useState(String(proveedor?.forma_pago ?? ''))
  const [tiempoEntrega, setTiempoEntrega] = useState(String(proveedor?.tiempo_entrega ?? ''))
  const [validezOferta, setValidezOferta] = useState(String(proveedor?.validez_oferta ?? ''))

  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [error, setError] = useState('')

  if (!proveedor) return null

  const busy = submitting || deleting

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!razonSocial.trim()) {
      setError('La razón social es obligatoria.')
      return
    }

    setSubmitting(true)
    try {
      await cotizacionesService.actualizarProveedor(cotizacionId, proveedor.id, {
        razon_social: razonSocial.trim(),
        ruc: ruc.trim(),
        cod_proveedor_his: codProveedorHis.trim(),
        celular: celular.trim(),
        forma_pago: formaPago.trim(),
        tiempo_entrega: tiempoEntrega.trim(),
        validez_oferta: validezOferta.trim(),
      })
      onUpdated?.(proveedor.id)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el proveedor.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    setError('')
    try {
      await cotizacionesService.eliminarProveedor(cotizacionId, proveedor.id)
      onDeleted?.(proveedor.id)
      onClose()
    } catch (err) {
      setConfirmingDelete(false)
      setError(err.message || 'No se pudo eliminar el proveedor.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg max-h-[85vh] flex flex-col bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-neutral-900 truncate">
              {proveedor.razon_social ?? 'Proveedor'}
            </h2>
            <p className="text-xs text-brand-gray">
              {mode === 'edit'
                ? 'Edita los datos del proveedor.'
                : `RUC: ${proveedor.ruc ?? '—'}`}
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
            <div className="p-6 space-y-4 overflow-y-auto">
              {error && (
                <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {Object.entries(proveedor)
                  .filter(([key]) => key !== 'whatsapp_url')
                  .map(([key, value]) => (
                    <div key={key} className="space-y-0.5">
                      <p className="text-[11px] font-semibold uppercase text-brand-gray">
                        {key.replace(/_/g, ' ')}
                      </p>
                      <p className="text-neutral-800 break-words">
                        {value === null || value === undefined || value === ''
                          ? '—'
                          : typeof value === 'object'
                            ? JSON.stringify(value)
                            : String(value)}
                      </p>
                    </div>
                  ))}
              </div>

              {confirmingDelete && (
                <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-xs font-medium text-brand-red">
                    ¿Confirmas eliminar este proveedor de la cotización?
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
              <div className="flex flex-wrap items-center gap-2">
                {canEdit && !confirmingDelete && (
                  <>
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
                  </>
                )}
                {proveedor.whatsapp_url && !confirmingDelete && (
                  <a
                    href={proveedor.whatsapp_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                  >
                    Abrir WhatsApp
                  </a>
                )}
              </div>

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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label
                  htmlFor="edit-prov-razon"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Razón social *
                </label>
                <input
                  id="edit-prov-razon"
                  type="text"
                  required
                  value={razonSocial}
                  onChange={(e) => setRazonSocial(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-prov-ruc"
                  className="block text-xs font-medium text-neutral-700"
                >
                  RUC
                </label>
                <input
                  id="edit-prov-ruc"
                  type="text"
                  value={ruc}
                  onChange={(e) => setRuc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-prov-celular"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Celular (WhatsApp)
                </label>
                <input
                  id="edit-prov-celular"
                  type="text"
                  value={celular}
                  onChange={(e) => setCelular(e.target.value)}
                  placeholder="9XXXXXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-prov-pago"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Forma de pago
                </label>
                <input
                  id="edit-prov-pago"
                  type="text"
                  value={formaPago}
                  onChange={(e) => setFormaPago(e.target.value)}
                  placeholder="Ej. Crédito 30 días"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-prov-entrega"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Tiempo de entrega
                </label>
                <input
                  id="edit-prov-entrega"
                  type="text"
                  value={tiempoEntrega}
                  onChange={(e) => setTiempoEntrega(e.target.value)}
                  placeholder="Ej. 3 días hábiles"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-prov-validez"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Validez de oferta
                </label>
                <input
                  id="edit-prov-validez"
                  type="text"
                  value={validezOferta}
                  onChange={(e) => setValidezOferta(e.target.value)}
                  placeholder="Ej. 15 días"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-prov-cod"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Código HIS
                </label>
                <input
                  id="edit-prov-cod"
                  type="text"
                  value={codProveedorHis}
                  onChange={(e) => setCodProveedorHis(e.target.value)}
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
