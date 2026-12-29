import { useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboardService } from '@/modules/dashboard/services/dashboardService'

function formatShortDate(value) {
  if (!value) return '—'
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) return `${match[3]}/${match[2]}/${match[1]}`
  return String(value)
}

function buildReqUrl(empresaDb, desde, hasta, estado = '') {
  const params = new URLSearchParams()
  if (empresaDb) params.set('empresa_db', empresaDb)
  if (desde) params.set('desde', desde)
  if (hasta) params.set('hasta', hasta)
  if (estado) params.set('estado', estado)
  const query = params.toString()
  return query ? `/requerimientos?${query}` : '/requerimientos'
}

export function EmpresasBreakdownCard({ empresas = [], desde = '', hasta = '', error = '' }) {
  const [showEmpty, setShowEmpty] = useState(false)

  const normalized = empresas
    .map(dashboardService.normalizeEmpresaRow)
    .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, 'es'))

  const conRequerimientos = normalized.filter((row) => row.total > 0)
  const sinRequerimientos = normalized.filter((row) => row.total === 0)
  const visibleRows = showEmpty ? normalized : conRequerimientos
  const totalGeneral = conRequerimientos.reduce((sum, row) => sum + row.total, 0)

  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h2 className="text-base font-semibold text-neutral-900">Requerimientos</h2>
        <span className="text-xs font-medium text-brand-gray tabular-nums">
          {totalGeneral} en total
        </span>
      </div>

      {error ? (
        <p className="text-sm text-brand-red py-4">{error}</p>
      ) : normalized.length === 0 ? (
        <p className="text-sm text-brand-gray py-6 text-center">
          No hay empresas disponibles en este periodo.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs text-brand-gray">
                  <th className="py-2 pr-3 text-left font-medium">Empresa</th>
                  <th className="py-2 px-2 text-right font-medium">Sin aut.</th>
                  <th className="py-2 px-2 text-right font-medium">Total</th>
                  <th className="py-2 pl-2 text-right font-medium hidden xl:table-cell">Último</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-sm text-brand-gray">
                      No hay requerimientos registrados en este periodo.
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => (
                    <tr key={row.key} className="hover:bg-neutral-50 transition-colors">
                      <td className="py-2.5 pr-3 font-medium text-neutral-900">
                        <Link
                          to={buildReqUrl(row.empresaDb, desde, hasta)}
                          className="hover:text-brand-red transition-colors"
                        >
                          {row.nombre}
                        </Link>
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {row.sinAutorizar > 0 ? (
                          <Link
                            to={buildReqUrl(row.empresaDb, desde, hasta, 'S')}
                            className="font-medium text-amber-700 hover:underline"
                          >
                            {row.sinAutorizar}
                          </Link>
                        ) : (
                          <span className="text-neutral-400">0</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums font-semibold text-neutral-900">
                        {row.total}
                      </td>
                      <td className="py-2.5 pl-2 text-right tabular-nums text-xs text-brand-gray hidden xl:table-cell">
                        {formatShortDate(row.ultimo)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {sinRequerimientos.length > 0 && (
            <button
              type="button"
              onClick={() => setShowEmpty((prev) => !prev)}
              className="mt-3 text-xs text-brand-gray hover:text-neutral-800 transition-colors cursor-pointer"
            >
              {sinRequerimientos.length}{' '}
              {sinRequerimientos.length === 1 ? 'empresa' : 'empresas'} sin requerimientos (
              {showEmpty ? 'ocultar' : 'ver'})
            </button>
          )}
        </>
      )}
    </div>
  )
}
