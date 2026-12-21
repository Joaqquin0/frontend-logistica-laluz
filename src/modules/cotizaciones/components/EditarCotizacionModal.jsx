import { useState } from 'react'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'

export function EditarCotizacionModal({ isOpen, onClose, cotizacion, onUpdated }) {
  const [titulo, setTitulo] = useState(cotizacion?.titulo ?? '')
  const [moneda, setMoneda] = useState(cotizacion?.moneda ?? 'PEN')
  const [fechaLimite, setFechaLimite] = useState(
    cotizacion?.fecha_limite ? String(cotizacion.fecha_limite).slice(0, 10) : '',
  )
  const [observacion, setObservacion] = useState(cotizacion?.observacion ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen || !cotizacion) return null

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!titulo.trim()) {
      setError('El título es obligatorio.')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        titulo: titulo.trim(),
        moneda,
        fecha_limite: fechaLimite || null,
        observacion: observacion.trim() || null,
      }
      const response = await cotizacionesService.update(cotizacion.id, payload)
      onUpdated?.(response)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar la cotización.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-neutral-900">Editar Cotización</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="text-neutral-400 hover:text-neutral-700 text-xl leading-none px-2 cursor-pointer disabled:opacity-40"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="edit-titulo" className="block text-xs font-medium text-neutral-700">
              Título *
            </label>
            <input
              id="edit-titulo"
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-moneda" className="block text-xs font-medium text-neutral-700">
                Moneda
              </label>
              <select
                id="edit-moneda"
                value={moneda}
                onChange={(e) => setMoneda(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              >
                <option value="PEN">PEN (Soles)</option>
                <option value="USD">USD (Dólares)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-fecha" className="block text-xs font-medium text-neutral-700">
                Fecha límite
              </label>
              <input
                id="edit-fecha"
                type="date"
                value={fechaLimite}
                onChange={(e) => setFechaLimite(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-obs" className="block text-xs font-medium text-neutral-700">
              Observación
            </label>
            <input
              id="edit-obs"
              type="text"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
            />
          </div>

          <div className="pt-2 border-t border-neutral-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
