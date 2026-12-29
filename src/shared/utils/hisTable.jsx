export const EMPRESAS = [
  'BDV0004',
  'CAPULLOS',
  'CLJAEN',
  'CLOFTALMO',
  'CLTACNA_TEST',
  'ETEL',
  'IOLL',
  'SELUCE',
]

export const PAGE_SIZE_OPTIONS = [10, 20, 50]

const HIDDEN_COLUMNS = new Set(['empresa_db'])

const COLUMN_LABELS = {
  razon_social: 'Razón social',
  sede: 'Sede',
  ano_periodo: 'Año',
  cod_periodo: 'Periodo',
  num_requeri: 'N° Req.',
  nro_requerimiento: 'N° Req.',
  fecha: 'Fecha',
  fec_requeri: 'Fecha',
  fecha_requerimiento: 'Fecha',
  fec_emision: 'Fecha',
  ind_estado: 'Estado',
  estado: 'Estado',
  estado_nombre: 'Estado',
  area: 'Área',
  nom_area: 'Área',
  ubicacion_de: 'Área',
  solicitante: 'Solicitante',
  usuario: 'Usuario',
  observacion: 'Observación',
  items_count: 'Ítems',
  total_items: 'Ítems',
  cantidad: 'Cantidad',
  cod_articulo: 'Código',
  des_articulo: 'Artículo',
  descripcion: 'Descripción',
  unidad: 'Unidad',
  ultimo_precio: 'Últ. precio (c/IGV)',
  titulo: 'Título',
  moneda: 'Moneda',
  fecha_limite: 'Fecha límite',
  ruc: 'RUC',
  telefono: 'Teléfono',
  celular: 'Celular',
  correo: 'Correo',
  contacto: 'Contacto',
}

export const ESTADO_BADGES = {
  S: { label: 'Sin autorizar', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  A: { label: 'Autorizado', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  C: { label: 'Con conformidad', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  X: { label: 'Anulado', className: 'bg-brand-red/10 text-brand-red border-brand-red/30' },
  borrador: { label: 'Borrador', className: 'bg-neutral-100 text-neutral-700 border-neutral-200' },
  en_cotizacion: { label: 'En cotización', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  adjudicada: { label: 'Adjudicada', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  anulada: { label: 'Anulada', className: 'bg-brand-red/10 text-brand-red border-brand-red/30' },
}

export function getCurrentMonthRange() {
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

export function formatColumnLabel(key) {
  const normalized = key.toLowerCase()
  if (COLUMN_LABELS[normalized]) return COLUMN_LABELS[normalized]
  const clean = key.replace(/_/g, ' ').toLowerCase()
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

export function formatCellValue(col, value) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'object') return JSON.stringify(value)

  const colLower = col.toLowerCase()
  if (colLower === 'ind_estado' || colLower === 'estado') {
    const badge = ESTADO_BADGES[String(value)]
    if (badge) {
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${badge.className}`}
        >
          {badge.label}
        </span>
      )
    }
  }

  return String(value)
}

// Columnas que siempre caben en una línea: nunca se parten.
const COMPACT_COLUMNS = new Set([
  'num_requeri',
  'nro_requerimiento',
  'ano_periodo',
  'cod_periodo',
  'fecha',
  'fec_requeri',
  'fecha_requerimiento',
  'fec_emision',
  'fecha_limite',
  'ind_estado',
  'estado',
  'estado_nombre',
  'items_count',
  'total_items',
  'cantidad',
  'cod_articulo',
  'unidad',
  'ultimo_precio',
  'stock',
  'moneda',
  'ruc',
  'telefono',
  'celular',
  'id',
])

// Columnas de texto libre: siempre pueden partirse en varias líneas.
const TEXT_COLUMNS = new Set([
  'razon_social',
  'observacion',
  'descripcion',
  'des_articulo',
  'solicitante',
  'titulo',
  'area',
  'nom_area',
  'ubicacion_de',
  'contacto',
  'correo',
])

const LONG_TEXT_THRESHOLD = 28

/**
 * Columnas cuyo contenido debe partirse en varias líneas para que la tabla
 * se ajuste al ancho disponible en vez de obligar a desplazarse a la derecha.
 */
export function getWrapColumns(rows, columns) {
  const wrap = new Set()
  for (const col of columns) {
    const lower = col.toLowerCase()
    if (COMPACT_COLUMNS.has(lower)) continue
    if (TEXT_COLUMNS.has(lower)) {
      wrap.add(col)
      continue
    }
    const hasLongValue = rows.some((row) => {
      const value = row?.[col]
      return typeof value === 'string' && value.trim().length > LONG_TEXT_THRESHOLD
    })
    if (hasLongValue) wrap.add(col)
  }
  return wrap
}

/** Clases de la celda según si su columna se parte o va en una sola línea. */
export function getCellClass(wrap) {
  return wrap ? 'min-w-40 max-w-72 whitespace-normal break-words' : 'whitespace-nowrap'
}

/**
 * Contenido de la celda. En columnas que se parten muestra como máximo 2 líneas
 * y deja el texto completo en el tooltip.
 */
export function renderCell(col, value, wrap, formatter = formatCellValue) {
  const content = formatter(col, value)
  if (!wrap || typeof content !== 'string') return content
  return (
    <span className="line-clamp-2" title={content}>
      {content}
    </span>
  )
}

export function extractList(response) {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.data?.data)) return response.data.data
  if (Array.isArray(response?.data?.requerimientos)) return response.data.requerimientos
  if (Array.isArray(response?.data?.proveedores)) return response.data.proveedores
  if (Array.isArray(response?.data?.items)) return response.data.items
  return []
}

export function getVisibleColumns(rows, limit = 8) {
  if (!rows || rows.length === 0) return []
  const cols = Object.keys(rows[0]).filter((col) => !HIDDEN_COLUMNS.has(col.toLowerCase()))
  const razonIndex = cols.findIndex((col) => col.toLowerCase() === 'razon_social')
  if (razonIndex > 0) {
    const [razonCol] = cols.splice(razonIndex, 1)
    cols.unshift(razonCol)
  }
  return cols.slice(0, limit)
}

export function countByEmpresa(rows) {
  const counts = {}
  for (const row of rows) {
    const key = row.empresa_db ?? row.EMPRESA_DB ?? ''
    if (key) counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}
