const HIDDEN_ITEM_COLUMNS = new Set(['empresa_db'])

const ITEM_COLUMN_LABELS = {
  cod_articulo: 'Código',
  des_articulo: 'Artículo',
  descripcion: 'Descripción',
  unidad: 'Unidad',
  cantidad: 'Cantidad',
  ultimo_precio: 'Últ. precio (c/IGV)',
  observacion: 'Observación',
  stock: 'Stock',
}

export function formatItemColumn(key) {
  const lower = key.toLowerCase()
  if (ITEM_COLUMN_LABELS[lower]) return ITEM_COLUMN_LABELS[lower]
  const clean = key.replace(/_/g, ' ').toLowerCase()
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

export function isPriceColumn(col) {
  const lower = String(col).toLowerCase()
  return (
    lower.includes('precio') ||
    lower.includes('costo') ||
    lower === 'importe' ||
    lower === 'subtotal'
  )
}

export function isQuantityColumn(col) {
  const lower = String(col).toLowerCase()
  return lower === 'cantidad' || lower === 'cant_requeri' || lower === 'cant_solicitada'
}

export function isNumericItemColumn(col) {
  const lower = String(col).toLowerCase()
  return (
    isPriceColumn(lower) ||
    isQuantityColumn(lower) ||
    lower === 'stock' ||
    lower === 'items_count' ||
    lower === 'total_items' ||
    lower === 'total'
  )
}

export function getItemUnit(item) {
  const raw =
    item?.unidad ?? item?.UNIDAD ?? item?.cod_unidad ?? item?.des_unidad ?? item?.und ?? ''
  return raw === null || raw === undefined ? '' : String(raw).trim()
}

export function formatPrice(value) {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (!Number.isFinite(num)) return String(value)
  const abs = Math.abs(num)
  const maxDecimals = abs > 0 && abs < 1 ? 4 : 2
  const formatted = num.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: maxDecimals,
  })
  return `S/ ${formatted}`
}

export function formatQuantityWithUnit(item, value) {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  const qtyText = Number.isFinite(num)
    ? num.toLocaleString('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: 4 })
    : String(value)
  const unit = getItemUnit(item)
  return unit ? `${qtyText} ${unit}` : qtyText
}

export function getItemColumns(items, max = 7) {
  if (!Array.isArray(items) || items.length === 0) return []
  const rawCols = Object.keys(items[0]).filter((col) => !HIDDEN_ITEM_COLUMNS.has(col.toLowerCase()))
  const hasQty = rawCols.some((c) => isQuantityColumn(c))
  const filtered = hasQty
    ? rawCols.filter((c) => {
        const lower = c.toLowerCase()
        return lower !== 'unidad' && lower !== 'cod_unidad' && lower !== 'des_unidad' && lower !== 'und'
      })
    : rawCols
  return filtered.slice(0, max)
}

/** Código de artículo con el que la API identifica el ítem (campo `articulos` al crear la cotización). */
export function getItemCode(item) {
  const code = item?.cod_articulo ?? item?.COD_ARTICULO
  return code === null || code === undefined ? '' : String(code).trim()
}

/** Códigos únicos de los ítems, en el orden del requerimiento. */
export function getItemCodes(items) {
  const codes = []
  const seen = new Set()
  for (const item of items ?? []) {
    const code = getItemCode(item)
    if (code && !seen.has(code)) {
      seen.add(code)
      codes.push(code)
    }
  }
  return codes
}

export function normalizeDetalle(response) {
  const root = response?.data ?? response ?? {}
  const cabecera = root.cabecera ?? root.requerimiento ?? root
  const items = root.items ?? root.detalle ?? cabecera.items ?? []
  return {
    cabecera,
    items: Array.isArray(items) ? items : [],
  }
}
