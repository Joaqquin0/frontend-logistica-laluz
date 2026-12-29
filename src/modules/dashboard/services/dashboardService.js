import { requerimientosService } from '@/modules/requerimientos/services/requerimientosService'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'
import { extractList } from '@/shared/utils/hisTable'

export const COTIZACION_ESTADOS = ['borrador', 'en_cotizacion', 'adjudicada', 'anulada']

function extractTotal(res) {
  const total =
    res?.total ??
    res?.data?.total ??
    res?.meta?.total ??
    (Array.isArray(res?.data) ? res.data.length : null)
  const numeric = Number(total)
  return Number.isFinite(numeric) ? numeric : null
}

function parseYmdToUtcDay(value) {
  if (!value) return null
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

function getTodayUtcDay() {
  const now = new Date()
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
}

export const dashboardService = {
  async getEmpresasResumen(params = {}) {
    return requerimientosService.getEmpresas(params)
  },

  async getCotizacionesResumen(params = { per_page: 5 }) {
    return cotizacionesService.getAll(params)
  },

  async getCotizacionesPorEstado() {
    const results = await Promise.allSettled(
      COTIZACION_ESTADOS.map(async (estado) => {
        const res = await cotizacionesService.getAll({ estado, per_page: 5 })
        return {
          estado,
          total: extractTotal(res) ?? 0,
          items: extractList(res).slice(0, 5),
        }
      }),
    )

    const counts = {}
    const listas = {}
    for (const result of results) {
      if (result.status === 'fulfilled') {
        const { estado, total, items } = result.value
        counts[estado] = total
        listas[estado] = items
      }
    }
    if (Object.keys(counts).length === 0) {
      throw new Error('No se pudo obtener el conteo por estado de cotizaciones.')
    }
    return { counts, listas }
  },

  async getCotizacionesActivas() {
    const results = await Promise.allSettled([
      cotizacionesService.getAll({ estado: 'en_cotizacion', per_page: 50 }),
      cotizacionesService.getAll({ estado: 'borrador', per_page: 50 }),
    ])

    const items = []
    let truncated = false
    let fulfilledCount = 0

    for (const result of results) {
      if (result.status !== 'fulfilled') continue
      fulfilledCount += 1
      const list = extractList(result.value)
      const total = extractTotal(result.value)
      if (typeof total === 'number' && total > list.length) truncated = true
      items.push(...list)
    }

    if (fulfilledCount === 0) {
      throw new Error('No se pudieron consultar cotizaciones activas.')
    }

    const today = getTodayUtcDay()
    const withDiff = items
      .map((cot) => {
        const dueMs = parseYmdToUtcDay(cot?.fecha_limite)
        const diffDays = dueMs === null ? null : Math.round((dueMs - today) / 86400000)
        return { ...cot, diffDays }
      })
      .filter((cot) => cot.diffDays !== null)
      .sort((a, b) => a.diffDays - b.diffDays)

    return {
      vencidas: withDiff.filter((cot) => cot.diffDays < 0),
      proximas: withDiff.filter((cot) => cot.diffDays >= 0),
      truncated,
    }
  },

  extractTotal,

  normalizeEmpresaRow(row) {
    const toCount = (value) => {
      const n = Number(value)
      return Number.isFinite(n) && n >= 0 ? n : 0
    }

    const nombre = String(row?.razon_social ?? row?.empresa_db ?? 'Sin nombre').trim()
    const sinAutorizar = toCount(row?.req_sin_autorizar)
    const autorizados = toCount(row?.req_autorizados)
    const total = Math.max(toCount(row?.req_total), sinAutorizar + autorizados)

    return {
      key: String(row?.empresa_db ?? nombre),
      empresaDb: String(row?.empresa_db ?? ''),
      nombre,
      sinAutorizar,
      autorizados,
      total,
      ultimo: row?.ultimo ?? null,
    }
  },
}
