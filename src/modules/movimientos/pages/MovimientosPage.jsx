import { useState } from 'react'

const TIPOS_MOVIMIENTO = [
  { value: '', label: 'Todos' },
  { value: 'COMPRA', label: 'Compras' },
  { value: 'TRASLADO', label: 'Traslados' },
  { value: 'INGRESO', label: 'Ingresos' },
]

export function MovimientosPage() {
  const [tipo, setTipo] = useState('')

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Movimientos</h1>
          <p className="text-sm text-brand-gray">
            Vista unificada de compras, traslados e ingresos con filtros.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="tipo-movimiento" className="text-sm font-medium text-neutral-700">
            Tipo:
          </label>
          <select
            id="tipo-movimiento"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          >
            {TIPOS_MOVIMIENTO.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 shadow-xs p-6 text-sm text-brand-gray">
        Listado de movimientos{tipo ? ` (filtro: ${tipo})` : ''}. Conecta{' '}
        <code>movimientosService.getAll</code> cuando el endpoint esté disponible.
      </div>
    </section>
  )
}
