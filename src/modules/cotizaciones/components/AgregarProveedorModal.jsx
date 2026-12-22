import { useEffect, useState } from 'react'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'
import { extractList } from '@/shared/utils/hisTable'

export function AgregarProveedorModal({
  isOpen,
  onClose,
  cotizacionId,
  baseEmpresa = 'BDV0004',
  onAdded,
}) {
  const [buscar, setBuscar] = useState('')
  const [resultados, setResultados] = useState([])
  const [buscando, setBuscando] = useState(false)

  const [razonSocial, setRazonSocial] = useState('')
  const [ruc, setRuc] = useState('')
  const [codProveedorHis, setCodProveedorHis] = useState('')
  const [celular, setCelular] = useState('')
  const [formaPago, setFormaPago] = useState('')
  const [tiempoEntrega, setTiempoEntrega] = useState('')
  const [validezOferta, setValidezOferta] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    const term = buscar.trim()
    if (term.length < 3) return

    let active = true
    const timer = setTimeout(() => {
      setBuscando(true)
      cotizacionesService
        .buscarProveedoresHis({ buscar: term, empresa_db: baseEmpresa || 'BDV0004' })
        .then((res) => {
          if (!active) return
          setResultados(extractList(res))
        })
        .catch(() => {
          if (!active) return
          setResultados([])
        })
        .finally(() => {
          if (active) setBuscando(false)
        })
    }, 350)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [isOpen, buscar, baseEmpresa])

  if (!isOpen) return null

  function handleSelectHis(prov) {
    setRazonSocial(String(prov.razon_social ?? prov.RAZON_SOCIAL ?? prov.nombre ?? ''))
    setRuc(String(prov.ruc ?? prov.RUC ?? ''))
    setCodProveedorHis(String(prov.cod_proveedor ?? prov.cod_proveedor_his ?? prov.codigo ?? ''))
    setCelular(String(prov.celular ?? prov.telefono ?? prov.CONTACTO ?? ''))
    setBuscar('')
    setResultados([])
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!razonSocial.trim()) {
      setError('La razón social es obligatoria.')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        razon_social: razonSocial.trim(),
        ruc: ruc.trim() || undefined,
        cod_proveedor_his: codProveedorHis.trim() || undefined,
        celular: celular.trim() || undefined,
        forma_pago: formaPago.trim() || undefined,
        tiempo_entrega: tiempoEntrega.trim() || undefined,
        validez_oferta: validezOferta.trim() || undefined,
      }
      const response = await cotizacionesService.agregarProveedor(cotizacionId, payload)
      onAdded?.(response)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo agregar el proveedor.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">Agregar proveedor</h2>
            <p className="text-xs text-brand-gray">
              Busca en el HIS o registra los datos manualmente para la cotización #{cotizacionId}.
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
              {error}
            </div>
          )}

          <div className="space-y-2 bg-neutral-50 border border-neutral-200 rounded-xl p-3">
            <label htmlFor="prov-his-buscar" className="block text-xs font-medium text-neutral-700">
              Buscar proveedor en HIS (mín. 3 caracteres)
            </label>
            <input
              id="prov-his-buscar"
              type="text"
              value={buscar}
              onChange={(e) => {
                const value = e.target.value
                setBuscar(value)
                if (value.trim().length < 3) {
                  setResultados([])
                  setBuscando(false)
                }
              }}
              placeholder="RUC o razón social..."
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
            />
            {buscando && <p className="text-xs text-brand-gray">Buscando...</p>}
            {resultados.length > 0 && (
              <div className="max-h-40 overflow-y-auto divide-y divide-neutral-200 border border-neutral-200 rounded-lg bg-white">
                {resultados.map((prov, idx) => (
                  <button
                    key={prov.ruc ?? prov.cod_proveedor ?? idx}
                    type="button"
                    onClick={() => handleSelectHis(prov)}
                    className="w-full px-3 py-2 text-left hover:bg-brand-red/5 text-xs flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="font-medium text-neutral-900 truncate">
                      {prov.razon_social ?? prov.RAZON_SOCIAL ?? prov.nombre ?? '—'}
                    </span>
                    <span className="text-brand-gray shrink-0">{prov.ruc ?? prov.RUC ?? ''}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="prov-razon" className="block text-xs font-medium text-neutral-700">
                Razón social *
              </label>
              <input
                id="prov-razon"
                type="text"
                required
                value={razonSocial}
                onChange={(e) => setRazonSocial(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prov-ruc" className="block text-xs font-medium text-neutral-700">
                RUC
              </label>
              <input
                id="prov-ruc"
                type="text"
                value={ruc}
                onChange={(e) => setRuc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prov-celular" className="block text-xs font-medium text-neutral-700">
                Celular (WhatsApp)
              </label>
              <input
                id="prov-celular"
                type="text"
                value={celular}
                onChange={(e) => setCelular(e.target.value)}
                placeholder="9XXXXXXXX"
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prov-pago" className="block text-xs font-medium text-neutral-700">
                Forma de pago
              </label>
              <input
                id="prov-pago"
                type="text"
                value={formaPago}
                onChange={(e) => setFormaPago(e.target.value)}
                placeholder="Ej. Crédito 30 días"
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prov-entrega" className="block text-xs font-medium text-neutral-700">
                Tiempo de entrega
              </label>
              <input
                id="prov-entrega"
                type="text"
                value={tiempoEntrega}
                onChange={(e) => setTiempoEntrega(e.target.value)}
                placeholder="Ej. 3 días hábiles"
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prov-validez" className="block text-xs font-medium text-neutral-700">
                Validez de oferta
              </label>
              <input
                id="prov-validez"
                type="text"
                value={validezOferta}
                onChange={(e) => setValidezOferta(e.target.value)}
                placeholder="Ej. 15 días"
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prov-cod" className="block text-xs font-medium text-neutral-700">
                Código HIS
              </label>
              <input
                id="prov-cod"
                type="text"
                value={codProveedorHis}
                onChange={(e) => setCodProveedorHis(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>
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
              {submitting ? 'Agregando...' : 'Agregar proveedor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
