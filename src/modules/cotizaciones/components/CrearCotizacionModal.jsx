import { useState } from 'react'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'

const EMPRESAS = [
  'BDV0004',
  'CAPULLOS',
  'CLJAEN',
  'CLOFTALMO',
  'CLTACNA_TEST',
  'ETEL',
  'IOLL',
  'SELUCE',
]

function getDefaultDeadline() {
  const date = new Date()
  date.setDate(date.getDate() + 5)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function emptyRequerimiento() {
  return {
    empresa_db: 'SELUCE',
    ano_periodo: String(new Date().getFullYear()),
    cod_periodo: String(new Date().getMonth() + 1).padStart(2, '0'),
    num_requeri: '',
  }
}

export function CrearCotizacionModal({
  isOpen,
  onClose,
  initialRequerimientos = [],
  onCreated,
}) {
  const [titulo, setTitulo] = useState('')
  const [moneda, setMoneda] = useState('PEN')
  const [fechaLimite, setFechaLimite] = useState(getDefaultDeadline)
  const [observacion, setObservacion] = useState('')
  const [agruparPorDescripcion, setAgruparPorDescripcion] = useState(true)
  const [requerimientos, setRequerimientos] = useState(() =>
    initialRequerimientos.length > 0 ? initialRequerimientos : [emptyRequerimiento()],
  )

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const uniqueEmpresas = new Set(
    requerimientos.map((r) => r.empresa_db?.trim()).filter(Boolean),
  )
  const hasMultipleEmpresas = uniqueEmpresas.size > 1
  const isReadOnlyReqs = initialRequerimientos.length > 0

  function handleReqChange(index, field, value) {
    setRequerimientos((prev) =>
      prev.map((req, idx) => {
        if (idx !== index) return req
        // Si cambia el requerimiento, los ítems elegidos ya no le corresponden.
        // eslint-disable-next-line no-unused-vars
        const { articulos, ...rest } = req
        return { ...rest, [field]: value }
      }),
    )
  }

  function handleIncludeAllItems(index) {
    setRequerimientos((prev) =>
      prev.map((req, idx) => {
        if (idx !== index) return req
        // eslint-disable-next-line no-unused-vars
        const { articulos, ...rest } = req
        return rest
      }),
    )
  }

  function handleAddReq() {
    const defaultEmpresa = requerimientos[0]?.empresa_db || 'SELUCE'
    setRequerimientos((prev) => [
      ...prev,
      { ...emptyRequerimiento(), empresa_db: defaultEmpresa },
    ])
  }

  function handleRemoveReq(index) {
    setRequerimientos((prev) => prev.filter((_, idx) => idx !== index))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const cleanReqs = requerimientos
      .map((r) => ({
        empresa_db: r.empresa_db.trim(),
        ano_periodo: String(r.ano_periodo).trim(),
        cod_periodo: String(r.cod_periodo).trim(),
        num_requeri: String(r.num_requeri).trim(),
        ...(Array.isArray(r.articulos) && r.articulos.length > 0
          ? { articulos: r.articulos }
          : {}),
      }))
      .filter((r) => r.empresa_db && r.ano_periodo && r.cod_periodo && r.num_requeri)

    if (!titulo.trim()) {
      setError('Ingresa un título para la cotización.')
      return
    }

    if (cleanReqs.length === 0) {
      setError('Agrega al menos un requerimiento con empresa, año, periodo y número.')
      return
    }

    const empresasClean = new Set(cleanReqs.map((r) => r.empresa_db))
    if (empresasClean.size > 1) {
      setError('Cada cotización debe corresponder a una sola empresa.')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        titulo: titulo.trim(),
        moneda,
        fecha_limite: fechaLimite || undefined,
        observacion: observacion.trim() || undefined,
        agrupar_por_descripcion: agruparPorDescripcion,
        requerimientos: cleanReqs,
      }
      const response = await cotizacionesService.create(payload)
      onCreated?.(response)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo crear la cotización.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-lg border border-neutral-200">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">Nueva cotización</h2>
            <p className="text-xs text-brand-gray">
              Genera una cotización en borrador a partir de requerimientos del HIS.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-700 text-xl leading-none px-2 cursor-pointer"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
              {error}
            </div>
          )}

          {hasMultipleEmpresas && (
            <div className="p-3.5 rounded-lg bg-brand-red/10 border border-brand-red/30 text-xs text-brand-red space-y-1">
              <p className="font-semibold">
                Múltiples empresas detectadas ({[...uniqueEmpresas].join(', ')})
              </p>
              <p>
                Cada cotización debe corresponder a una sola empresa. Deja requerimientos de una
                única empresa para continuar.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="cot-titulo" className="block text-xs font-medium text-neutral-700">
                Título *
              </label>
              <input
                id="cot-titulo"
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej. Insumos de laboratorio – diciembre"
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cot-moneda" className="block text-xs font-medium text-neutral-700">
                Moneda
              </label>
              <select
                id="cot-moneda"
                value={moneda}
                onChange={(e) => setMoneda(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              >
                <option value="PEN">PEN (Soles)</option>
                <option value="USD">USD (Dólares)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="cot-fecha" className="block text-xs font-medium text-neutral-700">
                Fecha límite
              </label>
              <input
                id="cot-fecha"
                type="date"
                value={fechaLimite}
                onChange={(e) => setFechaLimite(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="cot-obs" className="block text-xs font-medium text-neutral-700">
                Observación
              </label>
              <input
                id="cot-obs"
                type="text"
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                placeholder="Ej. Entrega en Sede Central"
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
            <input
              type="checkbox"
              checked={agruparPorDescripcion}
              onChange={(e) => setAgruparPorDescripcion(e.target.checked)}
              className="rounded border-neutral-300 accent-brand-red"
            />
            Agrupar ítems por descripción normalizada
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-neutral-700 uppercase tracking-wide">
                Requerimientos seleccionados ({requerimientos.length})
              </p>
              {!isReadOnlyReqs && (
                <button
                  type="button"
                  onClick={handleAddReq}
                  className="text-xs font-medium text-brand-red hover:underline cursor-pointer"
                >
                  + Agregar fila
                </button>
              )}
            </div>

            {isReadOnlyReqs ? (
              <div className="rounded-lg border border-neutral-200 overflow-hidden bg-neutral-50/50">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-100 border-b border-neutral-200 uppercase text-brand-gray">
                    <tr>
                      <th className="px-3 py-2 font-semibold">N° Req.</th>
                      <th className="px-3 py-2 font-semibold">Empresa</th>
                      <th className="px-3 py-2 font-semibold">Periodo</th>
                      <th className="px-3 py-2 font-semibold">Ítems</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200/70">
                    {requerimientos.map((req, idx) => (
                      <tr key={`${req.empresa_db}-${req.ano_periodo}-${req.cod_periodo}-${req.num_requeri}-${idx}`}>
                        <td className="px-3 py-2 font-semibold text-neutral-900 whitespace-nowrap">
                          {req.num_requeri}
                        </td>
                        <td className="px-3 py-2 text-neutral-700 whitespace-nowrap">
                          {req.empresa_db}
                        </td>
                        <td className="px-3 py-2 text-neutral-700 whitespace-nowrap">
                          {req.ano_periodo}-{req.cod_periodo}
                        </td>
                        <td className="px-3 py-2 text-neutral-700">
                          {Array.isArray(req.articulos) && req.articulos.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-full bg-brand-red/10 text-brand-red font-medium whitespace-nowrap">
                                {req.articulos.length} ítem(s)
                              </span>
                              <span
                                className="text-brand-gray break-all"
                                title={req.articulos.join(', ')}
                              >
                                {req.articulos.join(', ')}
                              </span>
                            </div>
                          ) : (
                            <span className="text-brand-gray">Todos los ítems</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="space-y-2">
                {requerimientos.map((req, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center bg-neutral-50 p-2.5 rounded-lg border border-neutral-200"
                  >
                    <select
                      value={req.empresa_db}
                      onChange={(e) => handleReqChange(idx, 'empresa_db', e.target.value)}
                      className="col-span-4 px-2 py-1.5 rounded border border-neutral-300 bg-white text-xs"
                    >
                      {EMPRESAS.map((emp) => (
                        <option key={emp} value={emp}>
                          {emp}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={req.ano_periodo}
                      onChange={(e) => handleReqChange(idx, 'ano_periodo', e.target.value)}
                      placeholder="Año"
                      className="col-span-2 px-2 py-1.5 rounded border border-neutral-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={req.cod_periodo}
                      onChange={(e) => handleReqChange(idx, 'cod_periodo', e.target.value)}
                      placeholder="Periodo"
                      className="col-span-2 px-2 py-1.5 rounded border border-neutral-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={req.num_requeri}
                      onChange={(e) => handleReqChange(idx, 'num_requeri', e.target.value)}
                      placeholder="N° Req."
                      className="col-span-3 px-2 py-1.5 rounded border border-neutral-300 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveReq(idx)}
                      disabled={requerimientos.length <= 1}
                      className="col-span-1 text-center text-neutral-400 hover:text-brand-red disabled:opacity-30 cursor-pointer"
                      aria-label="Quitar fila"
                    >
                      ×
                    </button>
                    <div className="col-span-12 flex items-center gap-2 text-[11px]">
                      {Array.isArray(req.articulos) && req.articulos.length > 0 ? (
                        <>
                          <span className="px-2 py-0.5 rounded-full bg-brand-red/10 text-brand-red font-medium">
                            {req.articulos.length} ítem(s) seleccionados
                          </span>
                          <span
                            className="text-brand-gray truncate"
                            title={req.articulos.join(', ')}
                          >
                            {req.articulos.join(', ')}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleIncludeAllItems(idx)}
                            className="ml-auto shrink-0 font-medium text-brand-red hover:underline cursor-pointer"
                          >
                            Incluir todos
                          </button>
                        </>
                      ) : (
                        <span className="text-brand-gray">Todos los ítems del requerimiento</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-neutral-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || hasMultipleEmpresas}
              className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {submitting ? 'Creando...' : 'Crear cotización'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
