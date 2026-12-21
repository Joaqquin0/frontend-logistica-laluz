import httpClient from '@/core/api/httpClient'

export class BaseService {
  constructor(resourceEndpoint = '/resources') {
    this.resourceEndpoint = resourceEndpoint
  }

  resourcePath(suffix = '') {
    return `${this.resourceEndpoint}${suffix}`
  }

  handleError(error) {
    if (error.response) {
      console.error(
        `Backend returned code ${error.response.status}, body was:`,
        error.response.data,
      )
      const message =
        error.response.data?.message ||
        'Ocurrió un error en la solicitud, inténtalo nuevamente.'
      return new Error(message)
    }

    console.error(`An error occurred: ${error.message}`)
    return new Error('No se pudo conectar con el servidor, inténtalo nuevamente.')
  }

  async getAll(params = {}) {
    try {
      const { data } = await httpClient.get(this.resourcePath(), { params })
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async getById(id) {
    try {
      const { data } = await httpClient.get(this.resourcePath(`/${id}`))
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async create(item) {
    try {
      const { data } = await httpClient.post(this.resourcePath(), item)
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async update(id, item) {
    try {
      const { data } = await httpClient.put(this.resourcePath(`/${id}`), item)
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  async delete(id) {
    try {
      const { data } = await httpClient.delete(this.resourcePath(`/${id}`))
      return data
    } catch (error) {
      throw this.handleError(error)
    }
  }
}
