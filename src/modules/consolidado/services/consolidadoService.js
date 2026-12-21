import httpClient from '@/core/api/httpClient'
import { BaseService } from '@/shared/services/baseService'

class ConsolidadoService extends BaseService {
  constructor() {
    super('/admin/logistica')
  }

  async getConsolidado(params = {}) {
    try {
      const { data } = await httpClient.get(this.resourcePath('/consolidado'), { params })
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }
}

export const consolidadoService = new ConsolidadoService()
