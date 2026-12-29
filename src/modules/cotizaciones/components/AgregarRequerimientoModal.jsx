import { Fragment, useEffect, useState, useCallback } from 'react'
import { requerimientosService } from '@/modules/requerimientos/services/requerimientosService'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'
import { getItemCode, getItemCodes, normalizeDetalle } from '@/modules/requerimientos/utils/requerimientoItems'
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
  // { [reqKey]: { req: payload, mode: 'all' | 'partial', codes: string[] } }
  const [selectedMap, setSelectedMap] = useState({})
  const [expandedKeys, setExpandedKeys] = useState({})
  const [itemsByReq, setItemsByReq] = useState({})
  const [loadingItemsByReq, setLoadingItemsByReq] = useState({})
  const [errorItemsByReq, setErrorItemsByReq] = useState({})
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

  const selectedEntries = Object.values(selectedMap)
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

  async function toggleExpand(event, row) {
    event.stopPropagation()
    const key = getReqKey(row)
    const nextExpanded = !expandedKeys[key]
    setExpandedKeys((prev) => ({ ...prev, [key]: nextExpanded }))

    if (!nextExpanded || itemsByReq[key] || loadingItemsByReq[key]) return

    const req = toPayloadReq(row)
    setLoadingItemsByReq((prev) => ({ ...prev, [key]: true }))
    setErrorItemsByReq((prev) => ({ ...prev, [key]: '' }))

    try {
      const res = await requerimientosService.getRequerimientoDetalle(
        req.empresa_db,
        req.ano_periodo,
        req.cod_periodo,
        req.num_requeri,
      )
      const { items } = normalizeDetalle(res)
      setItemsByReq((prev) => ({ ...prev, [key]: items }))
    } catch (err) {
      setErrorItemsByReq((prev) => ({
        ...prev,
        [key]: err.message || 'No se pudieron cargar los ítems del requerimiento.',
      }))
    } finally {
      setLoadingItemsByReq((prev) => ({ ...prev, [key]: false }))
    }
  }

  function toggleRow(row) {
    if (isAlreadyAdded(row) || isDifferentEmpresa(row)) return
    const key = getReqKey(row)
    setSelectedMap((prev) => {
      if (prev[key]?.mode === 'all') {
        const next = { ...prev }
        delete next[key]
        return next
      }
      return {
        ...prev,
        [key]: { req: toPayloadReq(row), mode: 'all', codes: [] },
      }
    })
  }

  function toggleItem(row, code) {
    if (isAlreadyAdded(row) || isDifferentEmpresa(row) || !code) return
    const key = getReqKey(row)
    const reqItems = itemsByReq[key] ?? []
    const allCodes = getItemCodes(reqItems)

    setSelectedMap((prev) => {
      const current = prev[key]
      const currentSet =
        current?.mode === 'all'
          ? new Set(allCodes)
          : new Set(current?.codes ?? [])

      if (currentSet.has(code)) {
        currentSet.delete(code)
      } else {
        currentSet.add(code)
      }

      if (currentSet.size === 0) {
        const next = { ...prev }
        delete next[key]
        return next
      }

      if (allCodes.length > 0 && currentSet.size === allCodes.length) {
        return {
          ...prev,
          [key]: { req: toPayloadReq(row), mode: 'all', codes: [] },
        }
      }

      return {
        ...prev,
        [key]: { req: toPayloadReq(row), mode: 'partial', codes: Array.from(currentSet) },
      }
    })
  }

  function handleFilterChange(setter, value) {
    setLoading(true)
    setError('')
    setter(value)
  }

  async function handleSubmit() {
    if (selectedEntries.length === 0) return

    const payload = selectedEntries.map((entry) =>
      entry.mode === 'partial'
        ? { ...entry.req, articulos: entry.codes }
        : entry.req,
    )

    setSubmitting(true)
    setError('')
    try {
      const response = await cotizacionesService.agregarRequerimientos(cotizacionId, payload)
      onAdded?.(response, payload.length)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudieron agregar los requerimientos.')
    } finally {
      setSubmitting(false)
    }
  }

  const partialItemsCount = selectedEntries.reduce(
    (sum, entry) => (entry.mode === 'partial' ? sum + entry.codes.length : sum),
    0,
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">Agregar requerimientos</h2>
            <p className="text-xs text-brand-gray">
              Marca un requerimiento completo o despliega sus ítems para elegir solo algunos.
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
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase text-brand-gray sticky top-0 z-10">
                    <tr>
                      <th className="px-3 py-2.5 w-16">
                        <span className="sr-only">Desplegar y seleccionar</span>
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
                      const sel = selectedMap[key]
                      const isFull = sel?.mode === 'all'
                      const isPartial = sel?.mode === 'partial'
                      const checked = alreadyAdded || isFull
                      const isExpanded = Boolean(expandedKeys[key])
                      const reqItems = itemsByReq[key] ?? []
                      const loadingItems = Boolean(loadingItemsByReq[key])
                      const errorItems = errorItemsByReq[key]

                      return (
                        <Fragment key={key || idx}>
                          <tr
                            onClick={() => toggleRow(row)}
                            className={
                              disabledRow
                                ? 'bg-neutral-50 text-neutral-400 cursor-not-allowed'
                                : `hover:bg-neutral-50 cursor-pointer ${
                                    isFull || isPartial ? 'bg-brand-red/5' : ''
                                  }`
                            }
                          >
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => toggleExpand(e, row)}
                                  disabled={disabledRow}
                                  aria-label={
                                    isExpanded
                                      ? 'Ocultar ítems del requerimiento'
                                      : 'Mostrar ítems del requerimiento'
                                  }
                                  aria-expanded={isExpanded}
                                  className="p-0.5 rounded text-neutral-500 hover:text-brand-red hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                >
                                  <svg
                                    className={`w-4 h-4 transition-transform ${
                                      isExpanded ? 'rotate-90' : ''
                                    }`}
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="m9 18 6-6-6-6" />
                                  </svg>
                                </button>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={disabledRow}
                                  onChange={() => {}}
                                  className="rounded border-neutral-300 accent-brand-red pointer-events-none disabled:opacity-60"
                                  aria-label="Seleccionar requerimiento completo"
                                />
                              </div>
                            </td>
                            <td
                              className={`px-4 py-2.5 font-medium ${
                                disabledRow ? 'text-neutral-500' : 'text-neutral-900'
                              }`}
                            >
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
                              {!alreadyAdded && !differentEmpresa && isPartial && (
                                <span className="ml-2 text-[11px] font-semibold px-1.5 py-0.5 rounded bg-brand-red/10 text-brand-red">
                                  {sel.codes.length} ítems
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

                          {isExpanded && (
                            <tr className="bg-neutral-50/80">
                              <td colSpan={5} className="px-6 py-3">
                                {loadingItems ? (
                                  <p className="text-xs text-brand-gray py-2">
                                    Cargando ítems del requerimiento...
                                  </p>
                                ) : errorItems ? (
                                  <p className="text-xs text-brand-red py-2">{errorItems}</p>
                                ) : reqItems.length === 0 ? (
                                  <p className="text-xs text-brand-gray py-2">
                                    Este requerimiento no tiene ítems.
                                  </p>
                                ) : (
                                  <div className="rounded-lg border border-neutral-200 bg-white overflow-hidden">
                                    <table className="w-full text-left text-xs">
                                      <thead className="bg-neutral-50 border-b border-neutral-200 text-[11px] uppercase text-brand-gray">
                                        <tr>
                                          <th className="px-3 py-2 w-8">
                                            <span className="sr-only">Elegir ítem</span>
                                          </th>
                                          <th className="px-3 py-2 font-semibold">Código</th>
                                          <th className="px-3 py-2 font-semibold">Artículo</th>
                                          <th className="px-3 py-2 font-semibold">Unidad</th>
                                          <th className="px-3 py-2 font-semibold text-right">
                                            Cant.
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-neutral-100">
                                        {reqItems.map((it, itemIdx) => {
                                          const code = getItemCode(it)
                                          const itemChecked =
                                            isFull || (isPartial && sel.codes.includes(code))
                                          return (
                                            <tr
                                              key={code || itemIdx}
                                              onClick={() => toggleItem(row, code)}
                                              className={`hover:bg-neutral-50 cursor-pointer ${
                                                itemChecked ? 'bg-brand-red/5' : ''
                                              }`}
                                            >
                                              <td className="px-3 py-2">
                                                <input
                                                  type="checkbox"
                                                  checked={itemChecked}
                                                  onChange={() => {}}
                                                  className="rounded border-neutral-300 accent-brand-red pointer-events-none"
                                                  aria-label={`Seleccionar ítem ${code}`}
                                                />
                                              </td>
                                              <td className="px-3 py-2 font-mono text-neutral-600 whitespace-nowrap">
                                                {code || '—'}
                                              </td>
                                              <td className="px-3 py-2 font-medium text-neutral-900">
                                                {it.des_articulo ??
                                                  it.DES_ARTICULO ??
                                                  it.descripcion ??
                                                  '—'}
                                              </td>
                                              <td className="px-3 py-2 text-neutral-600 whitespace-nowrap">
                                                {it.unidad ?? it.UNIDAD ?? '—'}
                                              </td>
                                              <td className="px-3 py-2 text-right text-neutral-700 whitespace-nowrap">
                                                {it.cantidad ?? it.CANTIDAD ?? '—'}
                                              </td>
                                            </tr>
                                          )
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </td>
                            </tr>
                          )}
                        </Fragment>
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
            <span className="font-semibold text-neutral-800">
              {selectedEntries.length} req.
            </span>
            {partialItemsCount > 0 && (
              <span className="ml-1 text-neutral-600">
                ({partialItemsCount} ítems específicos)
              </span>
            )}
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
              disabled={submitting || selectedEntries.length === 0}
              className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {submitting ? 'Agregando...' : `Agregar (${selectedEntries.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
