import { Link } from 'react-router-dom'
import { ESTADO_BADGES } from '@/shared/utils/hisTable'

const ESTADO_ORDER = [
  { key: 'borrador', label: 'Borrador', barClass: 'bg-neutral-400' },
  { key: 'en_cotizacion', label: 'En cotización', barClass: 'bg-amber-400' },
  { key: 'adjudicada', label: 'Adjudicada', barClass: 'bg-emerald-500' },
  { key: 'anulada', label: 'Anulada', barClass: 'bg-brand-red' },
]

function formatShortDate(value) {
  if (!value) return '—'
  const str = String(value)
  const ymd = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (ymd) return `${ymd[3]}/${ymd[2]}/${ymd[1]}`
  return str
}

export function CotizacionesResumenCard({
  recientes = [],
  porEstado = null,
  total = null,
  error = '',
}) {
  const totalPorEstado = porEstado
    ? Object.values(porEstado).reduce((sum, count) => sum + (Number(count) || 0), 0)
    : 0
  const baseTotal = typeof total === 'number' && total > 0 ? total : totalPorEstado

  return (
    <div className="bg-white rounded-xl border border-neutral-200 shadow-xs p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">Cotizaciones</h2>
          <p className="text-xs text-brand-gray">Resumen por estado y últimas cotizaciones.</p>
        </div>
        <Link
          to="/cotizaciones"
          className="text-xs font-semibold text-brand-red hover:text-brand-red-dark transition-colors"
        >
          Ver todas →
        </Link>
      </div>

      {error ? (
        <p className="text-sm text-brand-red py-2">{error}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {ESTADO_ORDER.map(({ key, label, barClass }) => {
              const count = porEstado ? Number(porEstado[key] ?? 0) : null
              const pct = baseTotal > 0 && count !== null ? Math.round((count / baseTotal) * 100) : 0

              return (
                <div
                  key={key}
                  className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-600">{label}</span>
                    <span className="text-sm font-bold text-neutral-900 tabular-nums">
                      {count === null ? '—' : count}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barClass}`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="border-t border-neutral-100 pt-4">
            <h3 className="text-xs font-semibold text-brand-gray uppercase tracking-wide mb-3">
              Últimas cotizaciones
            </h3>
            {recientes.length === 0 ? (
              <p className="text-sm text-brand-gray py-3">No hay cotizaciones registradas.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs text-brand-gray">
                      <th className="py-2 pr-4 font-semibold">Título</th>
                      <th className="py-2 pr-4 font-semibold">Estado</th>
                      <th className="py-2 pr-4 font-semibold">Moneda</th>
                      <th className="py-2 font-semibold">Fecha límite</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {recientes.map((cot) => {
                      const badge = ESTADO_BADGES[String(cot.estado ?? '')]
                      return (
                        <tr key={cot.id ?? cot.codigo ?? cot.titulo} className="hover:bg-neutral-50">
                          <td className="py-2.5 pr-4 font-medium text-neutral-900">
                            {cot.id ? (
                              <Link
                                to={`/cotizaciones/${cot.id}`}
                                className="hover:text-brand-red transition-colors"
                              >
                                {cot.titulo || `Cotización #${cot.id}`}
                              </Link>
                            ) : (
                              cot.titulo || '—'
                            )}
                          </td>
                          <td className="py-2.5 pr-4">
                            {badge ? (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                            ) : (
                              <span className="text-xs text-neutral-600">{cot.estado ?? '—'}</span>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 text-xs text-neutral-700">
                            {cot.moneda ?? '—'}
                          </td>
                          <td className="py-2.5 text-xs text-neutral-700 tabular-nums">
                            {formatShortDate(cot.fecha_limite)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
