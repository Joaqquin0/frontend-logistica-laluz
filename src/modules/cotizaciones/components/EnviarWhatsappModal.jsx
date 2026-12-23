import { useState } from 'react'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'

function extractResultados(response) {
  const root = response?.data ?? response ?? {}
  if (Array.isArray(root.resultados)) return root.resultados
  if (Array.isArray(root)) return root
  return []
}

export function EnviarWhatsappModal({
  isOpen,
  cotizacionId,
  proveedores = [],
  onClose,
  onSent,
}) {
  const [mensaje, setMensaje] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [resultados, setResultados] = useState(null)

  if (!isOpen) return null

  const isSingle = proveedores.length === 1
  const singleProv = isSingle ? proveedores[0] : null
  const proveedorIds = proveedores.map((p) => p.id).filter(Boolean)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSending(true)

    try {
      const payload = {}
      if (proveedorIds.length > 0) {
        payload.proveedor_ids = proveedorIds
      }
      if (mensaje.trim()) {
        payload.mensaje = mensaje.trim()
      }

      const response = await cotizacionesService.enviarWhatsapp(cotizacionId, payload)
      const list = extractResultados(response)
      setResultados(list)
      onSent?.(list)
    } catch (err) {
      setError(err.message || 'No se pudo enviar la solicitud por WhatsApp.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg max-h-[85vh] flex flex-col bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-neutral-900 truncate">
              Enviar solicitud por WhatsApp
            </h2>
            <p className="text-xs text-brand-gray truncate">
              {isSingle
                ? (singleProv?.razon_social ?? `Proveedor #${singleProv?.id}`)
                : `${proveedores.length} proveedores de la cotización #${cotizacionId}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="text-neutral-400 hover:text-neutral-700 text-xl leading-none px-2 cursor-pointer disabled:opacity-40"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        {resultados === null ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
            {error && (
              <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
                {error}
              </div>
            )}

            <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-neutral-600 space-y-1">
              <p>Se enviará el Excel de solicitud adjunto vía WhatsApp.</p>
              <p>
                Solo admite celulares peruanos (<span className="font-mono">9XXXXXXXX</span> o{' '}
                <span className="font-mono">519XXXXXXXX</span>). Si falla el envío automático, se
                mostrará el enlace <span className="font-mono">wa.me</span> para envío manual.
              </p>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="whatsapp-mensaje"
                className="block text-xs font-medium text-neutral-700"
              >
                Mensaje adicional (opcional)
              </label>
              <textarea
                id="whatsapp-mensaje"
                rows={3}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                disabled={sending}
                placeholder="Deja vacío para usar el mensaje predeterminado del sistema."
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red resize-none"
              />
            </div>

            <div className="pt-2 border-t border-neutral-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={sending}
                className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={sending}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                {sending ? 'Enviando...' : 'Enviar solicitud'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="p-6 space-y-3 overflow-y-auto">
              <p className="text-xs font-semibold uppercase text-brand-gray">
                Resultado del envío
              </p>
              {resultados.length === 0 ? (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                  Solicitud procesada correctamente.
                </div>
              ) : (
                <div className="space-y-2">
                  {resultados.map((res, idx) => {
                    const provMatch = proveedores.find(
                      (p) => String(p.id) === String(res.proveedor_id ?? res.id),
                    )
                    const label =
                      res.razon_social ??
                      provMatch?.razon_social ??
                      `Proveedor #${res.proveedor_id ?? idx + 1}`
                    const ok = Boolean(res.enviado)

                    return (
                      <div
                        key={res.proveedor_id ?? idx}
                        className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                          ok
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold truncate">{label}</span>
                          <span className="shrink-0 font-semibold">
                            {ok ? 'Enviado' : 'No enviado'}
                          </span>
                        </div>
                        {res.motivo && <p>{res.motivo}</p>}
                        {res.whatsapp_url && (
                          <a
                            href={res.whatsapp_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center px-2.5 py-1 rounded border border-emerald-300 bg-white text-emerald-700 font-medium hover:bg-emerald-100 transition-colors"
                          >
                            Abrir enlace manual (wa.me)
                          </a>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-neutral-200 bg-neutral-50 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark cursor-pointer"
              >
                Listo
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
