import { BaseService } from '@/shared/services/baseService'

class MovimientosService extends BaseService {
  constructor() {
    super('/movimientos')
  }
}

export const movimientosService = new MovimientosService()
