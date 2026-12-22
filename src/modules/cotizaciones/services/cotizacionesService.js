import httpClient from '@/core/api/httpClient'
import { BaseService } from '@/shared/services/baseService'

class CotizacionesService extends BaseService {
  constructor() {
    super('/admin/logistica/cotizaciones')
  }

  async cambiarEstado(id, estado) {
    try {
      const { data } = await httpClient.patch(this.resourcePath(`/${id}/estado`), { estado })
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async agregarRequerimientos(id, requerimientos) {
    try {
      const { data } = await httpClient.post(
        this.resourcePath(`/${id}/requerimientos`),
        { requerimientos },
      )
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async actualizarItem(id, itemId, payload) {
    try {
      const { data } = await httpClient.put(
        this.resourcePath(`/${id}/items/${itemId}`),
        payload,
      )
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async eliminarItem(id, itemId) {
    try {
      const { data } = await httpClient.delete(this.resourcePath(`/${id}/items/${itemId}`))
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async unirItems(id, payload) {
    try {
      const { data } = await httpClient.post(this.resourcePath(`/${id}/items/unir`), payload)
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async agregarProveedor(id, payload) {
    try {
      const { data } = await httpClient.post(
        this.resourcePath(`/${id}/proveedores`),
        payload,
      )
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async buscarProveedoresHis(params = {}) {
    try {
      const { data } = await httpClient.get('/admin/logistica/proveedores', { params })
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async actualizarProveedor(id, provId, payload) {
    try {
      const { data } = await httpClient.put(
        this.resourcePath(`/${id}/proveedores/${provId}`),
        payload,
      )
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async eliminarProveedor(id, provId) {
    try {
      const { data } = await httpClient.delete(
        this.resourcePath(`/${id}/proveedores/${provId}`),
      )
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async guardarPreciosProveedor(id, provId, precios) {
    try {
      const { data } = await httpClient.put(
        this.resourcePath(`/${id}/proveedores/${provId}/precios`),
        { precios },
      )
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async getCuadroComparativo(id) {
    try {
      const { data } = await httpClient.get(this.resourcePath(`/${id}/cuadro`))
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async adjudicar(id, payload) {
    try {
      const { data } = await httpClient.post(this.resourcePath(`/${id}/adjudicar`), payload)
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async descargarExcel(id, params = {}) {
    try {
      const response = await httpClient.get(this.resourcePath(`/${id}/excel`), {
        params,
        responseType: 'blob',
      })
      return response.data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async enviarWhatsapp(id, payload = {}) {
    try {
      const { data } = await httpClient.post(this.resourcePath(`/${id}/whatsapp`), payload)
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async importarExcelProveedor(id, provId, archivo) {
    try {
      const formData = new FormData()
      formData.append('archivo', archivo)
      const { data } = await httpClient.post(
        this.resourcePath(`/${id}/proveedores/${provId}/importar`),
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }
}

export const cotizacionesService = new CotizacionesService()
