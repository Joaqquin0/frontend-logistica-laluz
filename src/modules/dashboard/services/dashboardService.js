import { requerimientosService } from '@/modules/requerimientos/services/requerimientosService'
import { cotizacionesService } from '@/modules/cotizaciones/services/cotizacionesService'

export const dashboardService = {
  async getEmpresasResumen(params = {}) {
    return requerimientosService.getEmpresas(params)
  },

  async getCotizacionesResumen(params = { per_page: 5 }) {
    return cotizacionesService.getAll(params)
  },
}
