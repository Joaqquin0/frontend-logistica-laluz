import { useEffect, useState } from 'react'
import { consolidadoService } from '@/modules/consolidado/services/consolidadoService'
import { Skeleton } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'

const MONEDA_SYMBOL = {
  '01': 'S/',
  '02': '$',
  '04': '€',
  PEN: 'S/',
  USD: '$',
  EUR: '€',
}

function formatMoney(value, moneda = '01') {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (Number.isNaN(num)) return String(value)
  const symbol = MONEDA_SYMBOL[String(moneda).toUpperCase()] ?? `${moneda} `
  return `${symbol} ${num.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })}`
}

function formatNumber(value) {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (Number.isNaN(num)) return String(value)
  return num.toLocaleString('es-PE')
}

function formatDate(value) {
  if (!value) return '—'
  const raw = String(value).slice(0, 10)
  const [y, m, d] = raw.split('-')
  if (y && m && d) return `${d}/${m}/${y}`
  return String(value)
}

const TABS = [
  { key: 'proveedores', label: 'Proveedores' },
  { key: 'compras', label: 'Compras' },
  { key: 'cotizaciones', label: 'Cotizaciones portal' },
]

export function PreciosArticuloModal({ item, onClose }) {
  const empresaDb = item?.empresa_db ?? item?.EMPRESA_DB ?? ''
  const codigo = item?.cod_articulo ?? item?.COD_ARTICULO ?? item?.COD_ARTICULO_SERV ?? ''
  const familia = item?.cod_familia ?? item?.COD_FAMILIA ?? ''
  const razonSocial = item?.razon_social ?? item?.RAZON_SOCIAL ?? empresaDb

  const missingKeys = !empresaDb || !codigo

  const [response, setResponse] = useState(null)
  const [loading, setLoading] = useState(!missingKeys)
  const [error, setError] = useState(
    missingKeys ? 'Falta empresa_db o código de artículo para consultar precios.' : '',
  )
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [activeTab, setActiveTab] = useState('proveedores')

  const showSkeleton = useDelayedLoading(loading, { delayMs: 80, minDurationMs: 250 }) && !error

  useEffect(() => {
    if (missingKeys) return

    let active = true

    consolidadoService
      .getPreciosArticulo({ empresa_db: empresaDb, codigo, familia })
      .then((res) => {
        if (!active) return
        setResponse(res)
        setError('')
        setSelectedIndex(0)
      })
      .catch((err) => {
        if (!active) return
        setResponse(null)
        setError(err.message || 'No se pudieron obtener los precios del artículo.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [missingKeys, empresaDb, codigo, familia])

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const articulos = Array.isArray(response?.data) ? response.data : []
  const meta = response?.meta ?? {}
  const actual = articulos[selectedIndex] ?? articulos[0] ?? null
  const resumen = actual?.resumen ?? {}
  const proveedores = Array.isArray(actual?.proveedores) ? actual.proveedores : []
  const compras = Array.isArray(actual?.compras) ? actual.compras : []
  const cotizaciones = Array.isArray(actual?.cotizaciones_portal) ? actual.cotizaciones_portal : []

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="precios-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-neutral-200 shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-neutral-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="precios-modal-title" className="text-lg font-bold text-neutral-900">
              Último precio y proveedores
            </h2>
            <p className="text-sm text-brand-gray truncate">
              {razonSocial} · Código: <span className="font-medium text-neutral-800">{codigo}</span>
              {familia ? ` · Familia: ${familia}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg text-sm text-brand-gray hover:bg-neutral-100 hover:text-neutral-900 transition-colors cursor-pointer"
            aria-label="Cerrar"
          >
            Cerrar
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {showSkeleton ? (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="p-3 rounded-lg border border-neutral-200 space-y-2">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-6 w-28" />
                  </div>
                ))}
              </div>
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-44 w-full" />
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
              {error}
            </div>
          ) : !actual ? (
            <div className="p-6 text-center text-sm text-brand-gray">
              Sin información de precios para este artículo.
            </div>
          ) : (
            <div className="space-y-5 animate-fade-in">
              {meta.varios_articulos && articulos.length > 1 && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
                  <p className="text-xs font-medium text-amber-800">
                    Este código existe en varias familias. Selecciona un artículo:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {articulos.map((art, idx) => (
                      <button
                        key={`${art.cod_familia}-${art.cod_articulo}`}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                          idx === selectedIndex
                            ? 'bg-brand-red text-white border-brand-red'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:border-brand-red/50'
                        }`}
                      >
                        {art.cod_familia} — {art.descripcion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {meta.truncado && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  Resultado truncado al tope de 1 000 líneas. Conviene acortar el rango de fechas.
                </div>
              )}

              <div>
                <p className="text-sm font-semibold text-neutral-900">
                  {actual.descripcion}
                  {actual.de_baja ? (
                    <span className="ml-2 px-2 py-0.5 rounded text-xs bg-neutral-200 text-neutral-700">
                      De baja
                    </span>
                  ) : null}
                </p>
                <p className="text-xs text-brand-gray">
                  Familia: {actual.cod_familia} {actual.familia ? `— ${actual.familia}` : ''} · Precios HIS incluyen IGV
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg border border-neutral-200 bg-neutral-50/70">
                  <p className="text-xs text-brand-gray">Último precio (S/ incl. IGV)</p>
                  <p className="text-lg font-bold text-brand-red mt-0.5">
                    {formatMoney(resumen.ultimo_precio_pen, '01')}
                  </p>
                  <p className="text-xs text-brand-gray mt-0.5">
                    {formatDate(resumen.ultima_fecha)}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-neutral-200 bg-neutral-50/70">
                  <p className="text-xs text-brand-gray">Último proveedor</p>
                  <p className="text-sm font-semibold text-neutral-900 mt-1 line-clamp-2">
                    {resumen.ultimo_proveedor || 'Sin compras'}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-neutral-200 bg-neutral-50/70">
                  <p className="text-xs text-brand-gray">Promedio ponderado (S/)</p>
                  <p className="text-lg font-bold text-neutral-900 mt-0.5">
                    {formatMoney(resumen.precio_promedio_pen, '01')}
                  </p>
                  <p className="text-xs text-brand-gray mt-0.5">
                    Mín {formatMoney(resumen.precio_min_pen, '01')} · Máx {formatMoney(resumen.precio_max_pen, '01')}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-neutral-200 bg-neutral-50/70">
                  <p className="text-xs text-brand-gray">Resumen compras</p>
                  <p className="text-sm font-semibold text-neutral-900 mt-1">
                    {formatNumber(resumen.num_compras)} compras · {formatNumber(resumen.num_proveedores)} proveedores
                  </p>
                  <p className="text-xs text-brand-gray mt-0.5">
                    Maestro: {formatMoney(actual.precio_maestro, '01')}
                  </p>
                </div>
              </div>

              {resumen.ultimo_precio_pen != null &&
                actual.precio_maestro != null &&
                Math.abs(Number(resumen.ultimo_precio_pen) - Number(actual.precio_maestro)) > 0.001 && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    El último precio de compra ({formatMoney(resumen.ultimo_precio_pen, '01')}) difiere del precio maestro HIS ({formatMoney(actual.precio_maestro, '01')}). Se muestra el de la última orden registrada.
                  </p>
                )}

              <div className="border-b border-neutral-200 flex gap-2">
                {TABS.map((tab) => {
                  const count =
                    tab.key === 'proveedores'
                      ? proveedores.length
                      : tab.key === 'compras'
                        ? compras.length
                        : cotizaciones.length
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key)}
                      className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                        activeTab === tab.key
                          ? 'border-brand-red text-brand-red'
                          : 'border-transparent text-brand-gray hover:text-neutral-900'
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  )
                })}
              </div>

              {activeTab === 'proveedores' && (
                <div className="overflow-x-auto border border-neutral-200 rounded-lg">
                  {proveedores.length === 0 ? (
                    <p className="p-6 text-center text-sm text-brand-gray">
                      Sin compras registradas para este artículo.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 border-b border-neutral-200 uppercase text-brand-gray">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Proveedor</th>
                          <th className="px-3 py-2 font-semibold">RUC</th>
                          <th className="px-3 py-2 font-semibold text-right">Compras</th>
                          <th className="px-3 py-2 font-semibold">Última fecha</th>
                          <th className="px-3 py-2 font-semibold text-right">Últ. precio</th>
                          <th className="px-3 py-2 font-semibold text-right">Últ. precio (S/)</th>
                          <th className="px-3 py-2 font-semibold text-right">Promedio (S/)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {proveedores.map((p, idx) => (
                          <tr key={`${p.ruc ?? p.proveedor}-${idx}`} className="hover:bg-neutral-50">
                            <td className="px-3 py-2 text-neutral-800">
                              {p.proveedor || '—'}
                              {p.mejor_precio && (
                                <span className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-neutral-700 text-[10px] font-semibold">
                                  <svg
                                    className="w-3 h-3 text-neutral-500"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                   
                                  >
                                    <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" />
                                  </svg>
                                  Mejor
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-neutral-600 whitespace-nowrap">{p.ruc || '—'}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{formatNumber(p.num_compras)}</td>
                            <td className="px-3 py-2 whitespace-nowrap">{formatDate(p.ultima_fecha)}</td>
                            <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                              {formatMoney(p.ultimo_precio, p.ultima_moneda)}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap">
                              {formatMoney(p.ultimo_precio_pen, '01')}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                              {formatMoney(p.precio_promedio_pen ?? p.promedio_pen, '01')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {activeTab === 'compras' && (
                <div className="overflow-x-auto border border-neutral-200 rounded-lg">
                  {compras.length === 0 ? (
                    <p className="p-6 text-center text-sm text-brand-gray">
                      Sin líneas de orden de compra en el rango consultado.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 border-b border-neutral-200 uppercase text-brand-gray">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Fecha</th>
                          <th className="px-3 py-2 font-semibold">Orden</th>
                          <th className="px-3 py-2 font-semibold">Proveedor</th>
                          <th className="px-3 py-2 font-semibold text-right">Cant.</th>
                          <th className="px-3 py-2 font-semibold text-right">P. unit.</th>
                          <th className="px-3 py-2 font-semibold text-right">T.C.</th>
                          <th className="px-3 py-2 font-semibold text-right">Precio (S/)</th>
                          <th className="px-3 py-2 font-semibold">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {compras.map((c, idx) => (
                          <tr key={`${c.orden ?? ''}-${idx}`} className="hover:bg-neutral-50">
                            <td className="px-3 py-2 whitespace-nowrap">{formatDate(c.fecha)}</td>
                            <td className="px-3 py-2 whitespace-nowrap">{c.orden || '—'}</td>
                            <td className="px-3 py-2 text-neutral-800">{c.proveedor || '—'}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{formatNumber(c.cantidad)}</td>
                            <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                              {formatMoney(c.precio_unitario, c.moneda)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                              {c.tipo_cambio ? Number(c.tipo_cambio).toFixed(3) : '—'}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap">
                              {formatMoney(c.precio_pen, '01')}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {c.estado || '—'}
                              {c.compra_directa ? ' (Directa)' : ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {activeTab === 'cotizaciones' && (
                <div className="overflow-x-auto border border-neutral-200 rounded-lg">
                  {cotizaciones.length === 0 ? (
                    <p className="p-6 text-center text-sm text-brand-gray">
                      Sin respuestas en cotizaciones del portal.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 border-b border-neutral-200 uppercase text-brand-gray">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Cotización</th>
                          <th className="px-3 py-2 font-semibold">Proveedor</th>
                          <th className="px-3 py-2 font-semibold">Fecha resp.</th>
                          <th className="px-3 py-2 font-semibold text-right">Precio</th>
                          <th className="px-3 py-2 font-semibold">IGV</th>
                          <th className="px-3 py-2 font-semibold">Marca</th>
                          <th className="px-3 py-2 font-semibold">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {cotizaciones.map((q, idx) => (
                          <tr key={`${q.codigo ?? ''}-${q.ruc ?? ''}-${idx}`} className="hover:bg-neutral-50">
                            <td className="px-3 py-2">
                              <span className="font-medium text-neutral-800">{q.codigo || '—'}</span>
                              {q.titulo ? <span className="block text-brand-gray">{q.titulo}</span> : null}
                            </td>
                            <td className="px-3 py-2 text-neutral-800">{q.proveedor || '—'}</td>
                            <td className="px-3 py-2 whitespace-nowrap">{formatDate(q.fecha_respuesta)}</td>
                            <td className="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap">
                              {formatMoney(q.precio_unitario, q.moneda)}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {q.incluye_igv ? 'Incl. IGV' : 'Sin IGV'}
                            </td>
                            <td className="px-3 py-2">{q.marca || '—'}</td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {q.adjudicado ? (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-medium">
                                  Adjudicado
                                </span>
                              ) : q.disponible === false ? (
                                <span className="text-brand-gray">No disp.</span>
                              ) : (
                                <span className="text-neutral-600">Cotizado</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
