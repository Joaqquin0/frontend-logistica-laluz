import { useEffect, useState, useRef } from 'react'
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

const ESTADO_STEPS = [
  { id: 'borrador', label: 'Borrador' },
  { id: 'en_cotizacion', label: 'En cotización' },
  { id: 'adjudicada', label: 'Adjudicada' },
]

const NEXT_STEP = {
  borrador: { estado: 'en_cotizacion', label: 'Pasar a En cotización →', requiresConfirm: false },
  en_cotizacion: { estado: 'adjudicada', label: 'Pasar a Adjudicada →', requiresConfirm: true },
}

const ESTADO_LABELS = {
  borrador: 'Borrador',
  en_cotizacion: 'En cotización',
  adjudicada: 'Adjudicada',
  anulada: 'Anulada',
}

function getAdvanceRequirement(estado, items, proveedores) {
  if (estado === 'borrador') {
    const missing = []
    if (items.length === 0) missing.push('ítems')
    if (proveedores.length === 0) missing.push('proveedores')
    return missing.length > 0 ? `Faltan ${missing.join(' y ')}` : ''
  }
  if (estado === 'en_cotizacion') {
    if (items.length === 0) return 'Faltan ítems'
    if (proveedores.length === 0) return 'Faltan proveedores'
    return ''
  }
  return ''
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
  const [confirmEstado, setConfirmEstado] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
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

  useEffect(() => {
    if (!menuOpen) return
    function handleOutsideClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [menuOpen])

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

  async function handleCambiarEstado(nextStep, confirmed = false) {
    if (!nextStep) return
    if (nextStep.requiresConfirm && !confirmed) {
      setConfirmEstado(nextStep)
      return
    }

    setChangingEstado(true)
    setError('')
    setSuccessMsg('')

    try {
      await cotizacionesService.cambiarEstado(id, nextStep.estado)
      setConfirmEstado(null)
      setSuccessMsg(`Estado actualizado a "${ESTADO_LABELS[nextStep.estado] ?? nextStep.estado}".`)
      setLoading(true)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setConfirmEstado(null)
      setError(err.message || 'No se pudo cambiar el estado de la cotización.')
    } finally {
      setChangingEstado(false)
    }
  }

  const cotizacion = detalle?.cotizacion ?? {}
  const items = detalle?.items ?? []
  const proveedores = detalle?.proveedores ?? []
  const cuadro = detalle?.cuadro ?? null
  const currentStepIndex = ESTADO_STEPS.findIndex((s) => s.id === cotizacion.estado)
  const nextStep = NEXT_STEP[cotizacion.estado] ?? null
  const advanceMissing = nextStep
    ? getAdvanceRequirement(cotizacion.estado, items, proveedores)
    : ''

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
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <Link
              to="/cotizaciones"
              className="inline-flex items-center text-xs font-medium text-brand-gray hover:text-brand-red transition-colors"
            >
              ← Volver a Cotizaciones
            </Link>
            <h1 className="text-2xl font-bold text-neutral-900 truncate">
              {showSkeleton ? `Cotización #${id}` : cotizacion.titulo || `Cotización #${id}`}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                disabled={showSkeleton || !canEdit}
                aria-label="Más acciones"
                aria-expanded={menuOpen}
                className="px-2.5 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-bold text-neutral-700 hover:border-brand-red hover:text-brand-red disabled:opacity-50 transition-colors cursor-pointer leading-none"
              >
                ⋯
              </button>
              {menuOpen && canEdit && (
                <div className="absolute right-0 mt-1.5 w-40 rounded-xl border border-neutral-200 bg-white shadow-lg py-1 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      handleCambiarEstado({ estado: 'anulada', requiresConfirm: true })
                    }}
                    disabled={changingEstado}
                    className="w-full px-3.5 py-2 text-left text-sm font-medium text-brand-red hover:bg-brand-red/5 disabled:opacity-50 cursor-pointer"
                  >
                    Anular
                  </button>
                </div>
              )}
            </div>

            {!showSkeleton && canEdit && (
              <button
                type="button"
                onClick={() => setShowEditarModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:border-brand-red hover:text-brand-red transition-colors cursor-pointer"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
                <span>Editar</span>
              </button>
            )}

            {!showSkeleton && nextStep && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCambiarEstado(nextStep)}
                  disabled={changingEstado || loading || Boolean(advanceMissing)}
                  className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {changingEstado ? 'Guardando...' : nextStep.label}
                </button>
                {advanceMissing && (
                  <span className="text-xs font-medium text-amber-700">
                    {advanceMissing}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {showSkeleton ? (
          <div className="flex items-center gap-3">
            <Skeleton variant="text" className="h-4 w-20" />
            <Skeleton variant="text" className="h-px w-12" />
            <Skeleton variant="text" className="h-4 w-28" />
            <Skeleton variant="text" className="h-px w-12" />
            <Skeleton variant="text" className="h-4 w-24" />
          </div>
        ) : cotizacion.estado === 'anulada' ? (
          <p className="text-xs font-medium text-brand-red">
            Estado: Anulada
          </p>
        ) : (
          <div
            className="flex items-center gap-2 sm:gap-3 overflow-x-auto pb-1 select-none"
            aria-label="Progreso de la cotización"
          >
            {ESTADO_STEPS.map((step, index) => {
              const isCurrent = index === currentStepIndex
              const isCompleted = currentStepIndex >= 0 && index < currentStepIndex
              return (
                <div key={step.id} className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm">
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-full border ${
                        isCurrent
                          ? 'bg-brand-red border-brand-red'
                          : isCompleted
                            ? 'bg-emerald-600 border-emerald-600'
                            : 'bg-white border-neutral-400'
                      }`}
                    />
                    <span
                      className={
                        isCurrent
                          ? 'font-semibold text-neutral-900'
                          : isCompleted
                            ? 'font-medium text-emerald-700'
                            : 'text-neutral-500'
                      }
                    >
                      {step.label}
                    </span>
                  </div>
                  {index < ESTADO_STEPS.length - 1 && (
                    <span
                      className={`w-8 sm:w-14 h-px ${
                        currentStepIndex > index ? 'bg-emerald-500' : 'bg-neutral-300'
                      }`}
                    />
                  )}
                </div>
              )
            })}
          </div>
        )}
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

            {activeTab === 'cuadro' && (
              <button
                type="button"
                onClick={handleDownloadCuadro}
                disabled={downloading || showSkeleton}
                className="px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-700 hover:border-brand-red hover:text-brand-red disabled:opacity-50 transition-colors cursor-pointer"
              >
                {downloading ? 'Descargando...' : 'Descargar comparativo'}
              </button>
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
      {confirmEstado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-neutral-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-neutral-900">
                Confirmar cambio de estado
              </h2>
              <button
                type="button"
                onClick={() => setConfirmEstado(null)}
                disabled={changingEstado}
                className="text-neutral-400 hover:text-neutral-700 text-xl leading-none px-2 cursor-pointer disabled:opacity-40"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>
            <div className="p-6 text-sm text-neutral-700">
              {confirmEstado.estado === 'anulada' ? (
                <>
                  ¿Seguro que deseas anular la cotización{' '}
                  <span className="font-semibold text-neutral-900">
                    {cotizacion.codigo ?? `#${id}`}
                  </span>
                  ? Esta acción no se puede revertir.
                </>
              ) : (
                <>
                  ¿Seguro que deseas pasar la cotización{' '}
                  <span className="font-semibold text-neutral-900">
                    {cotizacion.codigo ?? `#${id}`}
                  </span>{' '}
                  a <span className="font-semibold text-neutral-900">{ESTADO_LABELS[confirmEstado.estado] ?? confirmEstado.estado}</span>?
                  Al adjudicar se bloqueará la edición de ítems y proveedores.
                </>
              )}
            </div>
            <div className="px-6 py-3 border-t border-neutral-200 bg-neutral-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmEstado(null)}
                disabled={changingEstado}
                className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleCambiarEstado(confirmEstado, true)}
                disabled={changingEstado}
                className="px-4 py-2 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark cursor-pointer disabled:opacity-50"
              >
                {changingEstado ? 'Guardando...' : 'Confirmar'}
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
