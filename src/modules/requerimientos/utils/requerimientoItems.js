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

export function getItemColumns(items, max = 7) {
  if (!Array.isArray(items) || items.length === 0) return []
  return Object.keys(items[0])
    .filter((col) => !HIDDEN_ITEM_COLUMNS.has(col.toLowerCase()))
    .slice(0, max)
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
