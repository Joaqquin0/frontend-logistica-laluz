import { useEffect, useRef, useState } from 'react'

export function ProveedorCard({
  proveedor,
  canEdit,
  downloading,
  onSelect,
  onDownloadSolicitud,
  onDownloadSolicitudPdf,
  onImportPrecios,
  onSendWhatsapp,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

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

  const hasWhatsappLink = Boolean(proveedor.whatsapp_url)

  return (
    <article className="group relative rounded-xl border border-neutral-200 bg-white p-4 flex flex-col justify-between gap-4 hover:border-brand-red/50 hover:shadow-sm transition-all">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-neutral-900">
              <button
                type="button"
                onClick={() => onSelect(proveedor)}
                className="text-left w-full truncate focus:outline-none focus-visible:underline cursor-pointer after:content-[''] after:absolute after:inset-0"
                title={proveedor.razon_social}
              >
                {proveedor.razon_social ?? '—'}
              </button>
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <p className="text-xs text-brand-gray">
                RUC: {proveedor.ruc ?? '—'}
              </p>
              {proveedor.solicitud_enviada_at && (
                <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Enviado
                  {Number(proveedor.solicitud_envios) > 1
                    ? ` (${proveedor.solicitud_envios})`
                    : ''}
                </span>
              )}
            </div>
          </div>

          <span
            className="shrink-0 text-lg leading-none text-neutral-400 group-hover:text-brand-red transition-colors"
            aria-hidden="true"
          >
            ›
          </span>
        </div>

        {proveedor.solicitud_error && (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            {proveedor.solicitud_error}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-neutral-100">
          <div className="min-w-0">
            <p className="text-brand-gray">Celular</p>
            <p className="font-medium text-neutral-800 truncate">
              {proveedor.celular ?? proveedor.telefono ?? '—'}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-brand-gray">Entrega</p>
            <p className="font-medium text-neutral-800 truncate">
              {proveedor.tiempo_entrega ?? '—'}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-brand-gray">Forma de pago</p>
            <p className="font-medium text-neutral-800 truncate">
              {proveedor.forma_pago ?? '—'}
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-2 pt-3 border-t border-neutral-100">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              disabled={downloading}
              aria-expanded={menuOpen}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-neutral-300 bg-white text-neutral-700 hover:border-brand-red hover:text-brand-red disabled:opacity-50 transition-colors cursor-pointer"
            >
              <svg
                className="w-3.5 h-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              <span>{downloading ? 'Descargando...' : 'Generar solicitud'}</span>
            </button>

            {menuOpen && (
              <div className="absolute left-0 bottom-full mb-1.5 w-48 rounded-xl border border-neutral-200 bg-white shadow-lg py-1 z-30">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onDownloadSolicitud(proveedor)
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-neutral-800 hover:bg-neutral-50 hover:text-brand-red flex items-center justify-between cursor-pointer"
                >
                  <span>Excel (.xlsx)</span>
                  <span className="text-[10px] font-semibold text-brand-gray uppercase">
                    Default
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onDownloadSolicitudPdf(proveedor)
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-neutral-800 hover:bg-neutral-50 hover:text-brand-red flex items-center justify-between cursor-pointer"
                >
                  <span>PDF (.pdf)</span>
                </button>
              </div>
            )}
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => onImportPrecios(proveedor)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-brand-red text-white hover:bg-brand-red-dark transition-colors cursor-pointer"
            >
              <svg
                className="w-3.5 h-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 21V9" />
                <path d="m7 14 5-5 5 5" />
                <path d="M5 3h14" />
              </svg>
              <span>Importar Precios</span>
            </button>
          )}
        </div>

        {canEdit ? (
          <button
            type="button"
            onClick={() => onSendWhatsapp(proveedor)}
            aria-label={`Enviar WhatsApp a ${proveedor.razon_social ?? 'proveedor'}`}
            title="Enviar por WhatsApp"
            className="shrink-0 w-8 h-8 inline-flex items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
              <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1Zm0 0a5 5 0 0 0 5 5m0 0h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1Z" />
            </svg>
          </button>
        ) : (
          hasWhatsappLink && (
            <a
              href={proveedor.whatsapp_url}
              target="_blank"
              rel="noreferrer"
              aria-label={`Abrir WhatsApp de ${proveedor.razon_social ?? 'proveedor'}`}
              title="Abrir WhatsApp"
              className="shrink-0 w-8 h-8 inline-flex items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
                <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1Zm0 0a5 5 0 0 0 5 5m0 0h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1Z" />
              </svg>
            </a>
          )
        )}
      </div>
    </article>
  )
}
