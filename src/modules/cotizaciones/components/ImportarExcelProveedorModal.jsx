import { useState } from 'react'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

export function ImportarExcelProveedorModal({
  proveedor,
  cotizacionId,
  onClose,
  onImported,
}) {
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!proveedor) return null

  function handleFileChange(event) {
    setError('')
    const selected = event.target.files?.[0] ?? null
    if (!selected) {
      setFile(null)
      return
    }

    if (!selected.name.toLowerCase().endsWith('.xlsx')) {
      setFile(null)
      setError('Solo se permiten archivos Excel con extensión .xlsx.')
      event.target.value = ''
      return
    }

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setFile(null)
      setError('El archivo excede el tamaño máximo permitido (5 MB).')
      event.target.value = ''
      return
    }

    setFile(selected)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!file) {
      setError('Selecciona el archivo .xlsx devuelto por el proveedor.')
      return
    }

    setSubmitting(true)
    try {
      const response = await cotizacionesService.importarExcelProveedor(
        cotizacionId,
        proveedor.id,
        file,
      )
      onImported?.(response, proveedor)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo importar el archivo Excel.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-neutral-900 truncate">
              Importar Excel de precios
            </h2>
            <p className="text-xs text-brand-gray truncate">
              {proveedor.razon_social ?? `Proveedor #${proveedor.id}`}
            </p>
          </div>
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

          <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-neutral-600 space-y-1">
            <p className="font-semibold text-neutral-800">Antes de subir el archivo:</p>
            <ul className="list-disc list-inside space-y-0.5">
              <li>Debe ser el mismo formato .xlsx de solicitud (máximo 5 MB).</li>
              <li>No borrar ni reordenar filas (la columna J oculta guarda el item_id).</li>
              <li>Los ítems sin precio se registrarán como no disponibles.</li>
              <li>Un archivo sin ningún precio será rechazado.</li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="excel-proveedor-file"
              className="block text-xs font-medium text-neutral-700"
            >
              Archivo Excel (.xlsx) *
            </label>
            <input
              id="excel-proveedor-file"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={handleFileChange}
              disabled={submitting}
              className="block w-full text-sm text-neutral-700 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border file:border-neutral-300 file:bg-white file:text-xs file:font-semibold file:text-neutral-700 hover:file:border-brand-red hover:file:text-brand-red cursor-pointer disabled:opacity-50"
            />
            {file && (
              <p className="text-xs text-emerald-700">
                Seleccionado: <span className="font-medium">{file.name}</span> (
                {(file.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-neutral-200 flex items-center justify-end gap-2">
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
              disabled={submitting || !file}
              className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Importando...' : 'Importar precios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
