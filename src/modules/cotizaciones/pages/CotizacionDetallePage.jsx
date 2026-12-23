import { useEffect, useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'
import { EditarCotizacionModal } from '@/modules/cotizaciones/components/EditarCotizacionModal'
import { AgregarRequerimientoModal } from '@/modules/cotizaciones/components/AgregarRequerimientoModal'
import { AgregarProveedorModal } from '@/modules/cotizaciones/components/AgregarProveedorModal'
import { EditarProveedorModal } from '@/modules/cotizaciones/components/EditarProveedorModal'
import { ImportarExcelProveedorModal } from '@/modules/cotizaciones/components/ImportarExcelProveedorModal'
import { EnviarWhatsappModal } from '@/modules/cotizaciones/components/EnviarWhatsappModal'
import { EditarItemModal } from '@/modules/cotizaciones/components/EditarItemModal'
import { Skeleton, SkeletonTable } from '@/shared/components/skeleton'
import { useDelayedLoading } from '@/shared/hooks/useDelayedLoading'

const ESTADO_BADGES = {
  borrador: { label: 'Borrador', className: 'bg-neutral-100 text-neutral-700 border-neutral-200' },
  en_cotizacion: { label: 'En cotización', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  adjudicada: { label: 'Adjudicada', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  anulada: { label: 'Anulada', className: 'bg-brand-red/10 text-brand-red border-brand-red/30' },
}

const VALID_TRANSITIONS = {
  borrador: ['en_cotizacion', 'anulada'],
  en_cotizacion: ['adjudicada', 'anulada'],
  adjudicada: ['en_cotizacion'],
  anulada: [],
}

const TRANSITION_LABELS = {
  en_cotizacion: 'Pasar a en cotización',
  adjudicada: 'Marcar adjudicada',
  anulada: 'Anular',
}

const TABS = [
  { id: 'items', label: 'Ítems' },
  { id: 'proveedores', label: 'Proveedores' },
  { id: 'cuadro', label: 'Cuadro comparativo' },
]

function normalizeDetalle(response) {
  const root = response?.data ?? response ?? {}
  const cotizacion = root.cotizacion ?? root
  const items = root.items ?? cotizacion.items ?? []
  const proveedores = root.proveedores ?? cotizacion.proveedores ?? []
  const cuadro = root.cuadro ?? cotizacion.cuadro ?? null
  return {
    cotizacion,
    items: Array.isArray(items) ? items : [],
    proveedores: Array.isArray(proveedores) ? proveedores : [],
    cuadro,
  }
}

function renderOrigen(item) {
  const origenes = item.origenes ?? item.origen ?? item.requerimientos ?? null
  if (!origenes) return '—'
  if (typeof origenes === 'string') return origenes
  if (Array.isArray(origenes)) {
    if (origenes.length === 0) return '—'
    return (
      <div className="space-y-1">
        {origenes.map((o, idx) => (
          <div key={idx} className="text-xs text-neutral-600">
            <span className="font-medium text-neutral-800">
              {o.razon_social ?? o.empresa_db ?? '—'}
            </span>
            {o.num_requeri ? ` · Req. ${o.num_requeri}` : ''}
            {o.cod_articulo ? ` (${o.cod_articulo})` : ''}
            {o.cantidad !== undefined ? ` — Cant: ${o.cantidad}` : ''}
          </div>
        ))}
      </div>
    )
  }
  return JSON.stringify(origenes)
}

export function CotizacionDetallePage() {
  const { id } = useParams()
  const [activeTab, setActiveTab] = useState('items')
  const [detalle, setDetalle] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [downloadingProvId, setDownloadingProvId] = useState(null)
  const [changingEstado, setChangingEstado] = useState(false)
  const [showAnularModal, setShowAnularModal] = useState(false)
  const [showEditarModal, setShowEditarModal] = useState(false)
  const [showAgregarReqModal, setShowAgregarReqModal] = useState(false)
  const [showAgregarProvModal, setShowAgregarProvModal] = useState(false)
  const [importProveedor, setImportProveedor] = useState(null)
  const [whatsappProveedores, setWhatsappProveedores] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)
  const [selectedProveedor, setSelectedProveedor] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const showSkeleton = useDelayedLoading(loading, { delayMs: 100, minDurationMs: 300 }) && !error

  useEffect(() => {
    let active = true

    cotizacionesService
      .getById(id)
      .then((response) => {
        if (!active) return
        setDetalle(normalizeDetalle(response))
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setDetalle(null)
        setError(err.message || 'No se pudo cargar el detalle de la cotización.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, reloadKey])

  const handleReload = useCallback(() => {
    setLoading(true)
    setError('')
    setReloadKey((k) => k + 1)
  }, [])

  async function handleDownloadCuadro() {
    setDownloading(true)
    try {
      const blob = await cotizacionesService.descargarExcel(id, { tipo: 'cuadro' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `cotizacion_${id}_cuadro.xlsx`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message || 'No se pudo descargar el Excel.')
    } finally {
      setDownloading(false)
    }
  }

  async function handleDownloadSolicitud(prov) {
    setDownloadingProvId(prov.id)
    setError('')
    try {
      const blob = await cotizacionesService.descargarExcel(id, {
        tipo: 'solicitud',
        proveedor_id: prov.id,
      })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `cotizacion_${id}_solicitud_${prov.id}.xlsx`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message || 'No se pudo descargar el Excel de solicitud.')
    } finally {
      setDownloadingProvId(null)
    }
  }

  async function handleCambiarEstado(nextEstado, confirmed = false) {
    if (nextEstado === 'anulada' && !confirmed) {
      setShowAnularModal(true)
      return
    }

    setChangingEstado(true)
    setError('')
    setSuccessMsg('')

    try {
      await cotizacionesService.cambiarEstado(id, nextEstado)
      setShowAnularModal(false)
      setSuccessMsg(`Estado actualizado a "${ESTADO_BADGES[nextEstado]?.label ?? nextEstado}".`)
      setLoading(true)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setShowAnularModal(false)
      setError(err.message || 'No se pudo cambiar el estado de la cotización.')
    } finally {
      setChangingEstado(false)
    }
  }

  const cotizacion = detalle?.cotizacion ?? {}
  const items = detalle?.items ?? []
  const proveedores = detalle?.proveedores ?? []
  const cuadro = detalle?.cuadro ?? null
  const estadoBadge = ESTADO_BADGES[cotizacion.estado] ?? null
  const nextEstados = VALID_TRANSITIONS[cotizacion.estado] ?? []

  const canEdit = cotizacion.estado === 'borrador' || cotizacion.estado === 'en_cotizacion'
  const firstOrigen = items
    .map((item) => {
      const list = item.origenes ?? item.origen ?? item.requerimientos
      return Array.isArray(list) ? list[0] : null
    })
    .find(Boolean)
  const baseEmpresa = String(
    firstOrigen?.empresa_db ??
      firstOrigen?.EMPRESA_DB ??
      cotizacion.empresa_db ??
      cotizacion.EMPRESA_DB ??
      items[0]?.empresa_db ??
      '',
  ).trim()
  const existingReqNums = items.flatMap((item) => {
    const list = item.origenes ?? item.origen ?? item.requerimientos
    if (!Array.isArray(list)) return []
    return list
      .map((o) => String(o.num_requeri ?? o.NUM_REQUERI ?? '').trim())
      .filter(Boolean)
  })

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/cotizaciones"
            className="inline-flex items-center text-xs font-medium text-brand-gray hover:text-brand-red transition-colors"
          >
            ← Volver a Cotizaciones
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-neutral-900">
              {showSkeleton ? `Cotización #${id}` : cotizacion.titulo || `Cotización #${id}`}
            </h1>
            {!showSkeleton && estadoBadge && (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${estadoBadge.className}`}
              >
                {estadoBadge.label}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!showSkeleton && canEdit && (
            <button
              type="button"
              onClick={() => setShowEditarModal(true)}
              className="px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:border-brand-red hover:text-brand-red transition-colors cursor-pointer"
            >
              Editar
            </button>
          )}
          {!showSkeleton && nextEstados.map((nextEstado) => {
            const isAnular = nextEstado === 'anulada'
            return (
              <button
                key={nextEstado}
                type="button"
                onClick={() => handleCambiarEstado(nextEstado)}
                disabled={changingEstado || loading}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
                  isAnular
                    ? 'border-brand-red/40 bg-white text-brand-red hover:bg-brand-red hover:text-white'
                    : 'border-neutral-300 bg-white text-neutral-700 hover:border-brand-red hover:text-brand-red'
                }`}
              >
                {changingEstado ? 'Guardando...' : TRANSITION_LABELS[nextEstado] ?? nextEstado}
              </button>
            )
          })}
          <button
            type="button"
            onClick={handleDownloadCuadro}
            disabled={downloading || showSkeleton}
            className="px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:border-brand-red hover:text-brand-red disabled:opacity-50 transition-colors cursor-pointer"
          >
            {downloading ? 'Descargando...' : 'Excel cuadro'}
          </button>
          <button
            type="button"
            onClick={handleReload}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-brand-red text-white text-sm font-medium hover:bg-brand-red-dark disabled:opacity-50 transition-colors cursor-pointer"
          >
            Actualizar
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center justify-between gap-4">
          <span>{successMsg}</span>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            className="text-emerald-700 hover:text-emerald-900 font-bold cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-brand-red/10 border border-brand-red/30 text-sm text-brand-red">
          {error}
        </div>
      )}

      {showSkeleton ? (
        <div className="space-y-6" aria-busy="true" aria-live="polite">
          <span className="sr-only">Cargando detalle de cotización...</span>
          <div className="bg-white rounded-xl border border-neutral-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Skeleton variant="text" className="h-3 w-20" />
              <Skeleton variant="text" className="h-4 w-24" />
            </div>
            <div className="space-y-2">
              <Skeleton variant="text" className="h-3 w-16" />
              <Skeleton variant="text" className="h-4 w-14" />
            </div>
            <div className="space-y-2">
              <Skeleton variant="text" className="h-3 w-24" />
              <Skeleton variant="text" className="h-4 w-28" />
            </div>
            <div className="space-y-2">
              <Skeleton variant="text" className="h-3 w-24" />
              <Skeleton variant="text" className="h-4 w-4/5" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-b border-neutral-200 pb-3">
            <Skeleton variant="rect" className="h-9 w-24 rounded-lg" />
            <Skeleton variant="rect" className="h-9 w-32 rounded-lg" />
            <Skeleton variant="rect" className="h-9 w-40 rounded-lg" />
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
            <SkeletonTable rows={6} columns={6} />
          </div>
        </div>
      ) : detalle ? (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-xl border border-neutral-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs font-medium text-brand-gray uppercase">Código / ID</p>
              <p className="mt-1 font-semibold text-neutral-900">
                {cotizacion.codigo ?? `#${cotizacion.id ?? id}`}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-brand-gray uppercase">Moneda</p>
              <p className="mt-1 font-semibold text-neutral-900">{cotizacion.moneda ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-brand-gray uppercase">Fecha límite</p>
              <p className="mt-1 font-semibold text-neutral-900">
                {cotizacion.fecha_limite ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-brand-gray uppercase">Observación</p>
              <p className="mt-1 text-neutral-700">{cotizacion.observacion || '—'}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3">
            <div className="flex flex-wrap gap-2">
              {TABS.map((tab) => {
                const count =
                  tab.id === 'items'
                    ? items.length
                    : tab.id === 'proveedores'
                      ? proveedores.length
                      : null
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-brand-red text-white'
                        : 'bg-white text-neutral-600 border border-neutral-200 hover:text-brand-red'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {count !== null && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          activeTab === tab.id
                            ? 'bg-white/20 text-white'
                            : 'bg-neutral-100 text-neutral-600'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {activeTab === 'items' && canEdit && (
              <button
                type="button"
                onClick={() => setShowAgregarReqModal(true)}
                className="px-3.5 py-2 rounded-lg bg-brand-red text-white text-xs font-semibold hover:bg-brand-red-dark transition-colors cursor-pointer"
              >
                + Agregar requerimiento
              </button>
            )}

            {activeTab === 'proveedores' && canEdit && (
              <div className="flex flex-wrap items-center gap-2">
                {proveedores.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setWhatsappProveedores(proveedores)}
                    className="px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    Enviar WhatsApp a todos
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAgregarProvModal(true)}
                  className="px-3.5 py-2 rounded-lg bg-brand-red text-white text-xs font-semibold hover:bg-brand-red-dark transition-colors cursor-pointer"
                >
                  + Agregar proveedor
                </button>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 shadow-xs overflow-hidden">
            {activeTab === 'items' && (
              items.length === 0 ? (
                <div className="p-8 text-center text-sm text-brand-gray">
                  Esta cotización no tiene ítems registrados.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase text-brand-gray">
                      <tr>
                        <th className="px-4 py-3 font-semibold">#</th>
                        <th className="px-4 py-3 font-semibold">Descripción</th>
                        <th className="px-4 py-3 font-semibold">Unidad</th>
                        <th className="px-4 py-3 font-semibold">Cantidad</th>
                        <th className="px-4 py-3 font-semibold">Últ. precio (c/IGV)</th>
                        <th className="px-4 py-3 font-semibold">Origen</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {items.map((item, idx) => (
                        <tr
                          key={item.id ?? idx}
                          onClick={() => setSelectedItem(item)}
                          className="hover:bg-brand-red/8 align-top cursor-pointer transition-colors"
                          title="Clic para ver detalle del ítem"
                        >
                          <td className="px-4 py-3 text-neutral-500 whitespace-nowrap">
                            {item.orden ?? idx + 1}
                          </td>
                          <td className="px-4 py-3 font-medium text-neutral-900">
                            {item.descripcion ?? '—'}
                          </td>
                          <td className="px-4 py-3 text-neutral-700 whitespace-nowrap">
                            {item.unidad ?? '—'}
                          </td>
                          <td className="px-4 py-3 text-neutral-700 whitespace-nowrap">
                            {item.cantidad ?? '—'}
                          </td>
                          <td className="px-4 py-3 text-neutral-700 whitespace-nowrap">
                            {item.ultimo_precio ?? '—'}
                          </td>
                          <td className="px-4 py-3">{renderOrigen(item)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === 'proveedores' && (
              proveedores.length === 0 ? (
                <div className="p-8 text-center text-sm text-brand-gray">
                  Aún no hay proveedores agregados a esta cotización.
                </div>
              ) : (
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {proveedores.map((prov, idx) => (
                    <div
                      key={prov.id ?? idx}
                      className="rounded-xl border border-neutral-200 bg-white p-4 flex flex-col justify-between gap-4 hover:border-brand-red/40 transition-colors"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-neutral-900 truncate" title={prov.razon_social}>
                              {prov.razon_social ?? '—'}
                            </h3>
                            <p className="text-xs text-brand-gray">
                              RUC: {prov.ruc ?? '—'}
                            </p>
                          </div>
                          {prov.solicitud_enviada_at && (
                            <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Enviado
                              {Number(prov.solicitud_envios) > 1
                                ? ` (${prov.solicitud_envios})`
                                : ''}
                            </span>
                          )}
                        </div>

                        {prov.solicitud_error && (
                          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                            {prov.solicitud_error}
                          </p>
                        )}

                        <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-neutral-100">
                          <div>
                            <p className="text-brand-gray">Celular</p>
                            <p className="font-medium text-neutral-800 truncate">
                              {prov.celular ?? prov.telefono ?? '—'}
                            </p>
                          </div>
                          <div>
                            <p className="text-brand-gray">Entrega</p>
                            <p className="font-medium text-neutral-800 truncate">
                              {prov.tiempo_entrega ?? '—'}
                            </p>
                          </div>
                          <div className="col-span-2">
                            <p className="text-brand-gray">Forma de pago</p>
                            <p className="font-medium text-neutral-800 truncate">
                              {prov.forma_pago ?? '—'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 pt-3 border-t border-neutral-100">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownloadSolicitud(prov)}
                            disabled={downloadingProvId === prov.id}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-neutral-300 bg-white text-neutral-700 hover:border-brand-red hover:text-brand-red disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            {downloadingProvId === prov.id ? 'Descargando...' : 'Excel solicitud'}
                          </button>

                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setImportProveedor(prov)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-brand-red text-white hover:bg-brand-red-dark transition-colors cursor-pointer"
                            >
                              Importar Excel
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedProveedor(prov)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-neutral-100 text-neutral-700 hover:bg-brand-red hover:text-white transition-colors cursor-pointer"
                          >
                            Más información
                          </button>

                          {canEdit ? (
                            <button
                              type="button"
                              onClick={() => setWhatsappProveedores([prov])}
                              className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                            >
                              WhatsApp
                            </button>
                          ) : (
                            prov.whatsapp_url && (
                              <a
                                href={prov.whatsapp_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                              >
                                WhatsApp
                              </a>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {activeTab === 'cuadro' && (
              cuadro ? (
                <div className="p-6 space-y-4">
                  <p className="text-xs text-brand-gray">
                    Datos del cuadro comparativo devueltos por el servidor (precios con IGV):
                  </p>
                  <pre className="p-4 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 overflow-x-auto max-h-96">
                    {JSON.stringify(cuadro, null, 2)}
                  </pre>
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-brand-gray">
                  No hay cuadro comparativo disponible todavía. Agrega proveedores y carga sus precios.
                </div>
              )
            )}
          </div>
        </div>
      ) : null}
      {showAnularModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-neutral-900">Anular Cotización</h2>
              <button
                type="button"
                onClick={() => setShowAnularModal(false)}
                disabled={changingEstado}
                className="text-neutral-400 hover:text-neutral-700 text-xl leading-none px-2 cursor-pointer disabled:opacity-40"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>
            <div className="p-6 text-sm text-neutral-700">
              ¿Seguro que deseas anular la cotización{' '}
              <span className="font-semibold text-neutral-900">
                {cotizacion.codigo ?? `#${id}`}
              </span>
              ? Esta acción no se puede revertir.
            </div>
            <div className="px-6 py-3 border-t border-neutral-200 bg-neutral-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAnularModal(false)}
                disabled={changingEstado}
                className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleCambiarEstado('anulada', true)}
                disabled={changingEstado}
                className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark cursor-pointer disabled:opacity-50"
              >
                {changingEstado ? 'Anulando...' : 'Proceder'}
              </button>
            </div>
          </div>
        </div>
      )}
      <EditarCotizacionModal
        key={`${showEditarModal}-${cotizacion.id ?? id}-${cotizacion.titulo ?? ''}`}
        isOpen={showEditarModal}
        onClose={() => setShowEditarModal(false)}
        cotizacion={cotizacion.id ? cotizacion : { ...cotizacion, id }}
        onUpdated={() => {
          setSuccessMsg('Cotización actualizada correctamente.')
          setLoading(true)
          setReloadKey((k) => k + 1)
        }}
      />
      <AgregarRequerimientoModal
        key={`${showAgregarReqModal}-${baseEmpresa}-${existingReqNums.length}`}
        isOpen={showAgregarReqModal}
        onClose={() => setShowAgregarReqModal(false)}
        cotizacionId={id}
        baseEmpresa={baseEmpresa}
        existingReqNums={existingReqNums}
        onAdded={(_, count) => {
          setSuccessMsg(
            count === 1
              ? 'Se agregó 1 requerimiento a la cotización.'
              : `Se agregaron ${count} requerimientos a la cotización.`,
          )
          setLoading(true)
          setReloadKey((k) => k + 1)
        }}
      />
      <AgregarProveedorModal
        key={`${showAgregarProvModal}-${baseEmpresa}`}
        isOpen={showAgregarProvModal}
        onClose={() => setShowAgregarProvModal(false)}
        cotizacionId={id}
        baseEmpresa={baseEmpresa || 'BDV0004'}
        onAdded={() => {
          setSuccessMsg('Proveedor agregado correctamente a la cotización.')
          setLoading(true)
          setReloadKey((k) => k + 1)
        }}
      />
      <EditarProveedorModal
        key={selectedProveedor?.id ?? 'prov-closed'}
        proveedor={selectedProveedor}
        cotizacionId={id}
        canEdit={canEdit}
        onClose={() => setSelectedProveedor(null)}
        onUpdated={() => {
          setSuccessMsg('Proveedor actualizado correctamente.')
          setLoading(true)
          setReloadKey((k) => k + 1)
        }}
        onDeleted={() => {
          setSuccessMsg('Proveedor eliminado correctamente.')
          setLoading(true)
          setReloadKey((k) => k + 1)
        }}
      />
      <ImportarExcelProveedorModal
        key={importProveedor?.id ?? 'import-closed'}
        proveedor={importProveedor}
        cotizacionId={id}
        onClose={() => setImportProveedor(null)}
        onImported={(_, prov) => {
          setSuccessMsg(
            `Precios importados correctamente para ${prov?.razon_social ?? 'el proveedor'}.`,
          )
          setLoading(true)
          setReloadKey((k) => k + 1)
        }}
      />
      <EnviarWhatsappModal
        key={
          whatsappProveedores
            ? whatsappProveedores.map((p) => p.id).join(',')
            : 'wa-closed'
        }
        isOpen={Boolean(whatsappProveedores)}
        cotizacionId={id}
        proveedores={whatsappProveedores ?? []}
        onClose={() => setWhatsappProveedores(null)}
        onSent={() => {
          setLoading(true)
          setReloadKey((k) => k + 1)
        }}
      />
      <EditarItemModal
        key={selectedItem?.id ?? 'closed'}
        item={selectedItem}
        cotizacionId={id}
        canEdit={canEdit}
        onClose={() => setSelectedItem(null)}
        onUpdated={() => {
          setSuccessMsg('Ítem actualizado correctamente.')
          setLoading(true)
          setReloadKey((k) => k + 1)
        }}
        onDeleted={() => {
          setSuccessMsg('Ítem eliminado correctamente.')
          setLoading(true)
          setReloadKey((k) => k + 1)
        }}
      />
    </section>
  )
}
