import { useEffect, useState, useCallback } from 'react'
import { requerimientosService } from '@/modules/requerimientos/services/requerimientosService'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'
import { SkeletonTable } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'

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

function getCurrentMonthRange() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const monthStr = String(month).padStart(2, '0')
  const lastDay = new Date(year, month, 0).getDate()
  return {
    desde: `${year}-${monthStr}-01`,
    hasta: `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`,
  }
}

function extractList(response) {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.data?.data)) return response.data.data
  if (Array.isArray(response?.data?.requerimientos)) return response.data.requerimientos
  return []
}

function getReqKey(row) {
  const empresa = row.empresa_db ?? row.EMPRESA_DB ?? ''
  const ano = row.ano_periodo ?? row.ANO_PERIODO ?? ''
  const periodo = row.cod_periodo ?? row.COD_PERIODO ?? ''
  const num = row.num_requeri ?? row.NUM_REQUERI ?? ''
  return `${empresa}|${ano}|${periodo}|${num}`
}

function toPayloadReq(row) {
  return {
    empresa_db: String(row.empresa_db ?? row.EMPRESA_DB ?? ''),
    ano_periodo: String(row.ano_periodo ?? row.ANO_PERIODO ?? ''),
    cod_periodo: String(row.cod_periodo ?? row.COD_PERIODO ?? ''),
    num_requeri: String(row.num_requeri ?? row.NUM_REQUERI ?? ''),
  }
}

function normalizeReqNum(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  return raw.replace(/^0+/, '') || '0'
}

export function AgregarRequerimientoModal({
  isOpen,
  onClose,
  cotizacionId,
  baseEmpresa = '',
  existingReqNums = [],
  onAdded,
}) {
  const [defaultRange] = useState(getCurrentMonthRange)
  const [empresaDb, setEmpresaDb] = useState(baseEmpresa || 'SELUCE')
  const [desde, setDesde] = useState(defaultRange.desde)
  const [hasta, setHasta] = useState(defaultRange.hasta)
  const [buscar, setBuscar] = useState('')
  const [debouncedBuscar, setDebouncedBuscar] = useState('')

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedMap, setSelectedMap] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const isEmpresaLocked = Boolean(baseEmpresa)

  const showSkeleton = useDelayedLoading(loading, { delayMs: 100, minDurationMs: 250 }) && !error

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedBuscar(buscar), 350)
    return () => clearTimeout(timer)
  }, [buscar])

  const fetchReqs = useCallback(async () => {
    const params = { empresa_db: empresaDb }
    if (desde) params.desde = desde
    if (hasta) params.hasta = hasta
    if (debouncedBuscar.trim()) params.buscar = debouncedBuscar.trim()
    return requerimientosService.getRequerimientos(params)
  }, [empresaDb, desde, hasta, debouncedBuscar])

  useEffect(() => {
    if (!isOpen) return
    let active = true

    fetchReqs()
      .then((res) => {
        if (!active) return
        setRows(extractList(res))
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setRows([])
        setError(err.message || 'No se pudieron cargar los requerimientos.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [isOpen, fetchReqs])

  if (!isOpen) return null

  const selectedList = Object.values(selectedMap)
  const existingNumSet = new Set(existingReqNums.map(normalizeReqNum).filter(Boolean))

  function isAlreadyAdded(row) {
    const num = normalizeReqNum(row.num_requeri ?? row.NUM_REQUERI)
    return Boolean(num) && existingNumSet.has(num)
  }

  function isDifferentEmpresa(row) {
    if (!baseEmpresa) return false
    const rowEmpresa = String(row.empresa_db ?? row.EMPRESA_DB ?? '').trim().toUpperCase()
    return Boolean(rowEmpresa) && rowEmpresa !== String(baseEmpresa).trim().toUpperCase()
  }

  function toggleRow(row) {
    if (isAlreadyAdded(row) || isDifferentEmpresa(row)) return
    const key = getReqKey(row)
    setSelectedMap((prev) => {
      if (prev[key]) {
        const next = { ...prev }
        delete next[key]
        return next
      }
      return { ...prev, [key]: toPayloadReq(row) }
    })
  }

  function handleFilterChange(setter, value) {
    setLoading(true)
    setError('')
    setter(value)
  }

  async function handleSubmit() {
    if (selectedList.length === 0) return

    setSubmitting(true)
    setError('')
    try {
      const response = await cotizacionesService.agregarRequerimientos(cotizacionId, selectedList)
      onAdded?.(response, selectedList.length)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudieron agregar los requerimientos.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">Agregar requerimientos</h2>
            <p className="text-xs text-brand-gray">
              Selecciona requerimientos por empresa para añadir sus ítems a la cotización #{cotizacionId}.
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

        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-neutral-50 border border-neutral-200 rounded-xl p-3">
            <div className="space-y-1">
              <label htmlFor="add-req-empresa" className="block text-xs font-medium text-brand-gray">
                Empresa
              </label>
              <select
                id="add-req-empresa"
                value={empresaDb}
                disabled={isEmpresaLocked}
                onChange={(e) => handleFilterChange(setEmpresaDb, e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red disabled:bg-neutral-100 disabled:text-neutral-600 disabled:cursor-not-allowed"
              >
                {(isEmpresaLocked ? [baseEmpresa] : EMPRESAS).map((emp) => (
                  <option key={emp} value={emp}>
                    {emp}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="add-req-desde" className="block text-xs font-medium text-brand-gray">
                Desde
              </label>
              <input
                id="add-req-desde"
                type="date"
                value={desde}
                onChange={(e) => handleFilterChange(setDesde, e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="add-req-hasta" className="block text-xs font-medium text-brand-gray">
                Hasta
              </label>
              <input
                id="add-req-hasta"
                type="date"
                value={hasta}
                onChange={(e) => handleFilterChange(setHasta, e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="add-req-buscar" className="block text-xs font-medium text-brand-gray">
                Buscar
              </label>
              <input
                id="add-req-buscar"
                type="text"
                value={buscar}
                onChange={(e) => handleFilterChange(setBuscar, e.target.value)}
                placeholder="Número o texto..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
              {error}
            </div>
          )}

          <div className="rounded-xl border border-neutral-200 overflow-hidden">
            {showSkeleton ? (
              <SkeletonTable rows={5} columns={5} />
            ) : rows.length === 0 ? (
              <div className="p-8 text-center text-sm text-brand-gray">
                No hay requerimientos para {empresaDb} en este rango.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase text-brand-gray sticky top-0">
                    <tr>
                      <th className="px-4 py-2.5 w-10">
                        <span className="sr-only">Seleccionar</span>
                      </th>
                      <th className="px-4 py-2.5 font-semibold">N° Req.</th>
                      <th className="px-4 py-2.5 font-semibold">Año / Periodo</th>
                      <th className="px-4 py-2.5 font-semibold">Fecha</th>
                      <th className="px-4 py-2.5 font-semibold">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {rows.map((row, idx) => {
                      const key = getReqKey(row)
                      const alreadyAdded = isAlreadyAdded(row)
                      const differentEmpresa = isDifferentEmpresa(row)
                      const disabledRow = alreadyAdded || differentEmpresa
                      const checked = alreadyAdded || Boolean(selectedMap[key])
                      return (
                        <tr
                          key={key || idx}
                          onClick={() => toggleRow(row)}
                          className={
                            disabledRow
                              ? 'bg-neutral-50 text-neutral-400 cursor-not-allowed'
                              : `hover:bg-neutral-50 cursor-pointer ${checked ? 'bg-brand-red/5' : ''}`
                          }
                        >
                          <td className="px-4 py-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={disabledRow}
                              onChange={() => {}}
                              className="rounded border-neutral-300 accent-brand-red pointer-events-none disabled:opacity-60"
                              aria-label="Seleccionar requerimiento"
                            />
                          </td>
                          <td className={`px-4 py-2.5 font-medium ${disabledRow ? 'text-neutral-500' : 'text-neutral-900'}`}>
                            {row.num_requeri ?? row.NUM_REQUERI ?? '—'}
                            {alreadyAdded && (
                              <span className="ml-2 text-[11px] font-medium px-1.5 py-0.5 rounded bg-neutral-200 text-neutral-600">
                                Agregado
                              </span>
                            )}
                            {!alreadyAdded && differentEmpresa && (
                              <span className="ml-2 text-[11px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                Otra empresa
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-neutral-700">
                            {row.ano_periodo ?? row.ANO_PERIODO ?? '—'} /{' '}
                            {row.cod_periodo ?? row.COD_PERIODO ?? '—'}
                          </td>
                          <td className="px-4 py-2.5 text-neutral-700">
                            {row.fec_requeri ?? row.fecha ?? row.fecha_requerimiento ?? '—'}
                          </td>
                          <td className="px-4 py-2.5 text-neutral-700">
                            {row.ind_estado ?? row.estado ?? '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-3 border-t border-neutral-200 bg-neutral-50 flex items-center justify-between shrink-0">
          <span className="text-xs text-brand-gray">
            Seleccionados:{' '}
            <span className="font-semibold text-neutral-800">{selectedList.length}</span>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || selectedList.length === 0}
              className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {submitting ? 'Agregando...' : `Agregar (${selectedList.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
