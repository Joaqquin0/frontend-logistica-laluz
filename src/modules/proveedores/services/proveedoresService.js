import httpClient from '@/core/api/httpClient'
import { BaseService } from '@/shared/services/baseService'

class ProveedoresService extends BaseService {
  constructor() {
    super('/admin/logistica')
  }

  async getProveedores(params = {}) {
    try {
      const { data } = await httpClient.get(this.resourcePath('/proveedores'), { params })
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }
}

export const proveedoresService = new ProveedoresService()
