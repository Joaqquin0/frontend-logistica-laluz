import httpClient from '@/core/api/httpClient'
import { BaseService } from '@/shared/services/baseService'

class RequerimientosService extends BaseService {
  constructor() {
    super('/admin/logistica')
  }

  async getEmpresas(params = {}) {
    try {
      const { data } = await httpClient.get(this.resourcePath('/empresas'), { params })
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async getRequerimientos(params = {}, { signal } = {}) {
    try {
      const { data } = await httpClient.get(this.resourcePath('/requerimientos'), {
        params,
        timeout: 60000,
        signal,
      })
      return data
    } catch (error) {
      if (error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError' || error?.name === 'AbortError') {
        throw error
      }
      throw this.handleError(error)
    }
  }

  async getRequerimientoDetalle(empresa, ano, periodo, num) {
    try {
      const { data } = await httpClient.get(
        this.resourcePath(`/requerimientos/${empresa}/${ano}/${periodo}/${num}`),
      )
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }
}

export const requerimientosService = new RequerimientosService()
