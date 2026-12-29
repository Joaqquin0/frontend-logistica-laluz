import { useEffect, useMemo, useRef, useState } from 'react'

function formatMoney(value, moneda = 'PEN') {
  const num = Number(value)
  if (!Number.isFinite(num)) return '—'
  const symbol = moneda === 'USD' ? '$ ' : 'S/ '
  return `${symbol}${num.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function CuadroComparativo({
  cuadro,
  moneda = 'PEN',
  canEdit = false,
  adjudicando = false,
  savingPrecio = false,
  onAdjudicarMejorPrecio,
  onAdjudicarSeleccion,
  onGuardarPrecio,
}) {
  const [selecciones, setSelecciones] = useState({})
  const [showProvCards, setShowProvCards] = useState(false)
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false)
  const [confirmAuto, setConfirmAuto] = useState(false)
  const [editingCell, setEditingCell] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [editError, setEditError] = useState('')
  const actionsMenuRef = useRef(null)

  useEffect(() => {
    if (!actionsMenuOpen) return
    function handleOutsideClick(event) {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target)) {
        setActionsMenuOpen(false)
        setConfirmAuto(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [actionsMenuOpen])

  const data = cuadro?.data ?? cuadro ?? null
  const proveedores = useMemo(
    () => (Array.isArray(data?.proveedores) ? data.proveedores : []),
    [data],
  )
  const items = useMemo(
    () => (Array.isArray(data?.items) ? data.items : []),
    [data],
  )
  const resumen = data?.resumen ?? null

  const seleccionEntries = Object.entries(selecciones)
  const seleccionCount = seleccionEntries.length
  const totalItemsCount = Number(resumen?.items ?? items.length)
  const busy = adjudicando || savingPrecio

  const totalPreliminar = useMemo(() => {
    if (seleccionEntries.length === 0) return 0
    let sum = 0
    for (const [itemId, precioId] of seleccionEntries) {
      const item = items.find((it) => String(it.item_id) === String(itemId))
      if (!item?.precios) continue
      const entry = Object.values(item.precios).find(
        (p) => String(p?.precio_id) === String(precioId),
      )
      if (!entry) continue
      const subtotal = Number(entry.subtotal)
      if (Number.isFinite(subtotal)) {
        sum += subtotal
      } else {
        const unit = Number(entry.precio_con_igv ?? entry.precio_unitario)
        const qty = Number(item.cantidad)
        if (Number.isFinite(unit) && Number.isFinite(qty)) sum += unit * qty
      }
    }
    return sum
  }, [items, seleccionEntries])

  if (!data || (proveedores.length === 0 && items.length === 0)) {
    return (
      <div className="p-8 text-center text-sm text-brand-gray">
        No hay cuadro comparativo disponible todavía. Agrega proveedores y carga sus precios.
      </div>
    )
  }

  function handleSelectCell(itemId, precioId) {
    if (!canEdit || busy) return
    setConfirmAuto(false)
    setSelecciones((prev) => {
      const next = { ...prev }
      if (String(next[itemId]) === String(precioId)) {
        delete next[itemId]
      } else {
        next[itemId] = precioId
      }
      return next
    })
  }

  function handleStartEdit(event, itemId, provId, currentPrice) {
    event.stopPropagation()
    if (!canEdit || busy) return
    setConfirmAuto(false)
    setActionsMenuOpen(false)
    setEditError('')
    setEditingCell({ itemId, provId })
    const num = Number(currentPrice)
    setEditValue(Number.isFinite(num) && num > 0 ? num.toFixed(2) : '')
  }

  function handleCancelEdit(event) {
    event?.stopPropagation()
    setEditingCell(null)
    setEditValue('')
    setEditError('')
  }

  async function handleSaveEdit(event, item, provId, entry) {
    event?.stopPropagation()
    const parsed = Math.round(Number(editValue) * 100) / 100
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setEditError('Ingresa un precio mayor a 0.')
      return
    }

    const precioPayload = {
      item_id: Number(item.item_id),
      precio_unitario: parsed,
      incluye_igv: true,
      marca: entry?.marca ?? '',
      disponible: true,
      observacion: entry?.observacion ?? '',
    }

    setEditError('')
    const ok = await onGuardarPrecio?.(provId, [precioPayload])
    if (ok) {
      setEditingCell(null)
      setEditValue('')
    }
  }

  async function handleConfirmAuto() {
    setConfirmAuto(false)
    setActionsMenuOpen(false)
    await onAdjudicarMejorPrecio?.()
  }

  async function handleSaveSeleccion() {
    if (seleccionCount === 0) return
    const payload = seleccionEntries.map(([itemId, precioId]) => ({
      item_id: Number(itemId),
      precio_id: Number(precioId),
    }))
    await onAdjudicarSeleccion?.(payload)
  }

  return (
    <div className="p-5 space-y-4">
      {resumen && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase text-brand-gray">Ítems</p>
            <p className="mt-1 text-lg font-bold text-neutral-900">{totalItemsCount}</p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase text-brand-gray">Adjudicados</p>
            <p className="mt-1 text-lg font-bold text-neutral-900">
              {resumen.items_adjudicados ?? 0} / {totalItemsCount}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase text-brand-gray">Total adjudicado</p>
            <p className="mt-1 text-lg font-bold text-neutral-900">
              {formatMoney(resumen.total_adjudicado ?? 0, moneda)}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase text-brand-gray">
              Total ref. últ. precio
            </p>
            <p className="mt-1 text-lg font-bold text-neutral-900">
              {resumen.total_referencial_ultimo_precio !== null &&
              resumen.total_referencial_ultimo_precio !== undefined
                ? formatMoney(resumen.total_referencial_ultimo_precio, moneda)
                : '—'}
            </p>
          </div>
        </div>
      )}

      {proveedores.length > 0 && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setShowProvCards((open) => !open)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 hover:text-brand-red transition-colors cursor-pointer"
          >
            <span>
              {showProvCards ? 'Ocultar detalles por proveedor' : 'Ver detalles por proveedor'}
            </span>
            <span className="text-neutral-400">({proveedores.length})</span>
            <svg
              className={`w-3.5 h-3.5 transition-transform ${showProvCards ? 'rotate-180' : ''}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {showProvCards && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 animate-fade-in">
              {proveedores.map((prov) => (
                <div
                  key={prov.id}
                  className="rounded-xl border border-neutral-200 bg-white p-3.5 space-y-2"
                >
                  <div className="min-w-0">
                    <p
                      className="text-sm font-bold text-neutral-900 truncate"
                      title={prov.razon_social}
                    >
                      {prov.razon_social ?? '—'}
                    </p>
                    <p className="text-[11px] text-brand-gray">RUC: {prov.ruc ?? '—'}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-neutral-100">
                    <div>
                      <p className="text-brand-gray">Cotizados</p>
                      <p className="font-semibold text-neutral-900">{prov.items_cotizados ?? 0}</p>
                    </div>
                    <div>
                      <p className="text-brand-gray">Total c/IGV</p>
                      <p className="font-semibold text-neutral-900">
                        {formatMoney(prov.total_con_igv ?? 0, moneda)}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-gray">Adjudicados</p>
                      <p className="font-semibold text-neutral-900">
                        {prov.items_adjudicados ?? 0}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-gray">Total adj.</p>
                      <p className="font-semibold text-neutral-900">
                        {formatMoney(prov.total_adjudicado ?? 0, moneda)}
                      </p>
                    </div>
                  </div>
                  <div className="text-[11px] text-neutral-500 pt-2 border-t border-neutral-100 flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>Pago: {prov.forma_pago ?? '—'}</span>
                    <span>Entrega: {prov.tiempo_entrega ?? '—'}</span>
                    {prov.fecha_respuesta && <span>Resp.: {prov.fecha_respuesta}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-neutral-600">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-brand-red/12 border border-brand-red/40" />
            Adjudicado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-neutral-200/80 border border-neutral-600" />
            Seleccionado (preliminar)
          </span>
        </div>
        {canEdit && (
          <p className="text-[11px] text-neutral-500">
            Haz clic en una opción por ítem para seleccionarla.
          </p>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-neutral-200">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-neutral-50 border-b border-neutral-200 text-[11px] uppercase text-brand-gray">
            <tr>
              <th className="px-3.5 py-3 font-semibold min-w-[220px]">Ítem</th>
              <th className="px-3 py-3 font-semibold text-right whitespace-nowrap">Cant.</th>
              <th className="px-3 py-3 font-semibold text-right whitespace-nowrap">
                Últ. precio (c/IGV)
              </th>
              {proveedores.map((prov) => (
                <th
                  key={prov.id}
                  className="px-3.5 py-3 font-semibold w-[210px] min-w-[200px] max-w-[220px] border-l border-neutral-200"
                >
                  <div className="truncate max-w-[190px]" title={prov.razon_social}>
                    {prov.razon_social ?? `Prov. #${prov.id}`}
                  </div>
                  <div className="font-normal normal-case text-[10px] text-neutral-400">
                    RUC: {prov.ruc ?? '—'}
                  </div>
                </th>
              ))}
              <th className="px-3 py-3 font-semibold text-right whitespace-nowrap border-l border-neutral-200">
                Ahorro vs últ.
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {items.map((item, idx) => {
              const ahorro = item.ahorro_vs_ultimo_pct
              const hasAhorro =
                ahorro !== null && ahorro !== undefined && Number.isFinite(Number(ahorro))
              const ahorroNum = Number(ahorro)
              const qty = Number(item.cantidad)

              return (
                <tr key={item.item_id ?? idx} className="align-top hover:bg-neutral-50/50">
                  <td className="px-3.5 py-3">
                    <p className="font-medium text-neutral-900">{item.descripcion ?? '—'}</p>
                    {item.ultimo_proveedor && (
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        Últ. prov.: {item.ultimo_proveedor}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right font-medium text-neutral-700 whitespace-nowrap">
                    {item.cantidad ?? '—'}
                  </td>
                  <td className="px-3 py-3 text-right text-neutral-700 whitespace-nowrap">
                    {item.ultimo_precio !== null && item.ultimo_precio !== undefined
                      ? formatMoney(item.ultimo_precio, moneda)
                      : '—'}
                  </td>

                  {proveedores.map((prov) => {
                    const entry =
                      item.precios?.[String(prov.id)] ?? item.precios?.[prov.id] ?? null
                    const isEditing =
                      editingCell &&
                      String(editingCell.itemId) === String(item.item_id) &&
                      String(editingCell.provId) === String(prov.id)

                    if (isEditing) {
                      const previewUnit = Number(editValue)
                      const previewSubtotal =
                        Number.isFinite(previewUnit) && previewUnit > 0 && Number.isFinite(qty)
                          ? previewUnit * qty
                          : null

                      return (
                        <td
                          key={prov.id}
                          onClick={(e) => e.stopPropagation()}
                          className="px-3 py-2.5 border-l border-neutral-200 bg-white space-y-2"
                        >
                          <label className="block text-[10px] font-semibold text-brand-gray">
                            Precio unit. (con IGV)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            autoFocus
                            value={editValue}
                            disabled={savingPrecio}
                            onChange={(e) => {
                              setEditValue(e.target.value)
                              if (editError) setEditError('')
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEdit(e, item, prov.id, entry)
                              if (e.key === 'Escape') handleCancelEdit(e)
                            }}
                            aria-label={`Precio unit. (con IGV) para ${item.descripcion ?? 'ítem'}`}
                            className="w-full px-2 py-1.5 rounded-lg border border-brand-red/60 text-xs font-medium text-neutral-900 focus:outline-none focus:ring-2 focus:ring-brand-red/30"
                          />
                          <p className="text-[11px] text-neutral-600 whitespace-nowrap">
                            Sub: {previewSubtotal !== null ? formatMoney(previewSubtotal, moneda) : '—'}
                          </p>
                          {editError && (
                            <p className="text-[11px] text-brand-red font-medium">{editError}</p>
                          )}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => handleSaveEdit(e, item, prov.id, entry)}
                              disabled={savingPrecio}
                              className="px-2.5 py-1 rounded-md bg-brand-red text-white text-[11px] font-semibold hover:bg-brand-red-dark disabled:opacity-50 cursor-pointer"
                            >
                              {savingPrecio ? 'Guardando...' : 'Guardar'}
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              disabled={savingPrecio}
                              className="px-2.5 py-1 rounded-md border border-neutral-300 bg-white text-neutral-700 text-[11px] font-medium hover:bg-neutral-50 disabled:opacity-50 cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        </td>
                      )
                    }

                    if (!entry || entry.disponible === false) {
                      return (
                        <td
                          key={prov.id}
                          className="p-2 border-l border-neutral-200 align-top h-px"
                        >
                          <div className="h-full min-h-[104px] rounded-lg border border-dashed border-neutral-200 bg-neutral-50/50 p-2.5 flex items-start justify-between gap-2 text-neutral-400">
                            <span>{entry && entry.disponible === false ? 'No disp.' : '—'}</span>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={(e) => handleStartEdit(e, item.item_id, prov.id, '')}
                                disabled={busy}
                                aria-label={`Ingresar precio de ${item.descripcion ?? 'ítem'}`}
                                title="Ingresar precio"
                                className="p-1 rounded border border-neutral-200 bg-white text-neutral-500 hover:border-brand-red hover:text-brand-red disabled:opacity-50 cursor-pointer shrink-0"
                              >
                                <svg
                                  className="w-3.5 h-3.5"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.9"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <path d="M12 20h9" />
                                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </td>
                      )
                    }

                    const isBest =
                      item.mejor_proveedor_id !== null &&
                      item.mejor_proveedor_id !== undefined &&
                      String(item.mejor_proveedor_id) === String(prov.id)
                    const isAdjudicated =
                      item.precio_adjudicado_id !== null &&
                      item.precio_adjudicado_id !== undefined &&
                      String(item.precio_adjudicado_id) === String(entry.precio_id)
                    const isSelected =
                      selecciones[item.item_id] !== undefined &&
                      String(selecciones[item.item_id]) === String(entry.precio_id)

                    return (
                      <td
                        key={prov.id}
                        className="p-2 border-l border-neutral-200 align-top h-px"
                      >
                        <div
                          role={canEdit ? 'button' : undefined}
                          tabIndex={canEdit ? 0 : undefined}
                          aria-pressed={canEdit ? isSelected : undefined}
                          onClick={
                            canEdit
                              ? () => handleSelectCell(item.item_id, entry.precio_id)
                              : undefined
                          }
                          onKeyDown={
                            canEdit
                              ? (e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault()
                                    handleSelectCell(item.item_id, entry.precio_id)
                                  }
                                }
                              : undefined
                          }
                          className={`group h-full min-h-[104px] flex flex-col rounded-lg border p-2.5 space-y-1.5 transition-all ${
                            canEdit
                              ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/40'
                              : ''
                          } ${
                            isSelected
                              ? 'border-neutral-800 bg-neutral-100/90 ring-1 ring-neutral-800 shadow-sm'
                              : isAdjudicated
                                ? 'border-brand-red/40 bg-brand-red/6 hover:border-brand-red'
                                : canEdit
                                  ? 'border-neutral-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-neutral-400 hover:shadow-sm'
                                  : 'border-transparent bg-transparent'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {canEdit && (
                                <span
                                  aria-hidden="true"
                                  className={`shrink-0 w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${
                                    isSelected
                                      ? 'border-neutral-900 bg-neutral-900'
                                      : isAdjudicated
                                        ? 'border-brand-red bg-brand-red text-white'
                                        : 'border-neutral-300 bg-white group-hover:border-neutral-500'
                                  }`}
                                >
                                  {isSelected && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                  )}
                                  {!isSelected && isAdjudicated && (
                                    <svg
                                      className="w-2.5 h-2.5"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="3.2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    >
                                      <path d="M20 6 9 17l-5-5" />
                                    </svg>
                                  )}
                                </span>
                              )}
                              <span className="text-[13px] font-bold text-neutral-900 whitespace-nowrap">
                                {formatMoney(entry.precio_con_igv ?? entry.precio_unitario, moneda)}
                              </span>
                            </div>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={(e) =>
                                  handleStartEdit(
                                    e,
                                    item.item_id,
                                    prov.id,
                                    entry.precio_con_igv ?? entry.precio_unitario,
                                  )
                                }
                                disabled={busy}
                                aria-label={`Editar precio de ${item.descripcion ?? 'ítem'}`}
                                title="Editar precio"
                                className="p-1 rounded border border-neutral-200 bg-white text-neutral-500 hover:border-brand-red hover:text-brand-red disabled:opacity-50 cursor-pointer shrink-0"
                              >
                                <svg
                                  className="w-3.5 h-3.5"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.9"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <path d="M12 20h9" />
                                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                                </svg>
                              </button>
                            )}
                          </div>

                          <p className="text-[11px] text-neutral-600 whitespace-nowrap">
                            Sub: {formatMoney(entry.subtotal, moneda)}
                          </p>

                          {(isBest || isAdjudicated) && (
                            <div className="flex flex-wrap items-center gap-1">
                              {isAdjudicated && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-brand-red text-white text-[10px] font-semibold">
                                  <svg
                                    className="w-3 h-3"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="M20 6 9 17l-5-5" />
                                  </svg>
                                  Adjudicado
                                </span>
                              )}
                              {isBest && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-neutral-700 text-[10px] font-semibold">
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
                                  Mejor precio
                                </span>
                              )}
                            </div>
                          )}

                          {entry.marca && (
                            <p className="text-[11px] text-neutral-500 truncate" title={entry.marca}>
                              Marca: {entry.marca}
                            </p>
                          )}
                          {entry.observacion && (
                            <p
                              className="text-[11px] text-neutral-500 truncate max-w-[180px]"
                              title={entry.observacion}
                            >
                              {entry.observacion}
                            </p>
                          )}
                        </div>
                      </td>
                    )
                  })}

                  <td className="px-3 py-3 text-right whitespace-nowrap border-l border-neutral-200">
                    {hasAhorro ? (
                      <span
                        className={`font-semibold ${
                          ahorroNum > 0
                            ? 'text-emerald-700'
                            : ahorroNum < 0
                              ? 'text-brand-red'
                              : 'text-neutral-600'
                        }`}
                      >
                        {`${ahorroNum.toFixed(1)}%`}
                      </span>
                    ) : (
                      <span className="text-neutral-400">—</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {canEdit && (
        <div className="sticky bottom-4 z-20 rounded-2xl border border-neutral-200 bg-white/95 backdrop-blur-xs shadow-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-brand-gray">
                Total preliminar (con IGV)
              </span>
              <span className="text-xl font-extrabold text-brand-red tabular-nums">
                {formatMoney(totalPreliminar, moneda)}
              </span>
            </div>
            <span className="h-8 w-px bg-neutral-200 hidden sm:inline-block" aria-hidden="true" />
            <span className="text-xs font-medium text-neutral-700">
              <span className="font-bold text-neutral-900">{seleccionCount}</span> de{' '}
              <span className="font-bold text-neutral-900">{totalItemsCount}</span> ítem(s)
              seleccionado(s)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {seleccionCount > 0 && (
              <button
                type="button"
                onClick={() => setSelecciones({})}
                disabled={busy}
                className="px-3 py-2 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 cursor-pointer"
              >
                Limpiar
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveSeleccion}
              disabled={busy || seleccionCount === 0}
              className="px-4 py-2 rounded-lg bg-brand-red text-white text-xs font-semibold hover:bg-brand-red-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {adjudicando ? 'Guardando...' : `Guardar selección (${seleccionCount})`}
            </button>

            <div className="relative" ref={actionsMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setActionsMenuOpen((open) => !open)
                  setConfirmAuto(false)
                }}
                disabled={busy}
                aria-label="Más opciones de adjudicación"
                aria-expanded={actionsMenuOpen}
                className="px-2.5 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-bold text-neutral-700 hover:border-brand-red hover:text-brand-red disabled:opacity-50 transition-colors cursor-pointer leading-none"
              >
                ⋯
              </button>

              {actionsMenuOpen && (
                <div className="absolute right-0 bottom-full mb-2 w-60 rounded-xl border border-neutral-200 bg-white shadow-lg p-2 z-30">
                  {confirmAuto ? (
                    <div className="p-1.5 space-y-2">
                      <p className="text-xs font-medium text-neutral-800">
                        ¿Adjudicar todos los ítems al menor precio disponible?
                      </p>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmAuto(false)}
                          disabled={busy}
                          className="px-2.5 py-1 rounded border border-neutral-300 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                        >
                          No
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmAuto}
                          disabled={busy}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                        >
                          Sí, adjudicar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmAuto(true)}
                      disabled={busy}
                      className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                    >
                      Adjudicar al mejor precio
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
