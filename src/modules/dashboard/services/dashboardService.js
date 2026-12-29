import { requerimientosService } from '@/modules/requerimientos/services/requerimientosService'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'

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
        return [estado, extractTotal(res) ?? 0]
      }),
    )
    const counts = {}
    for (const result of results) {
      if (result.status === 'fulfilled') {
        const [estado, total] = result.value
        counts[estado] = total
      }
    }
    if (Object.keys(counts).length === 0) {
      throw new Error('No se pudo obtener el conteo por estado de cotizaciones.')
    }
    return counts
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
    const otros = Math.max(0, total - sinAutorizar - autorizados)

    return {
      key: String(row?.empresa_db ?? nombre),
      nombre,
      sinAutorizar,
      autorizados,
      otros,
      total,
      ultimo: row?.ultimo ?? null,
    }
  },
}
