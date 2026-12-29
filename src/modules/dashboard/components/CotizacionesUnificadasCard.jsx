import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ESTADO_BADGES } from '@/shared/utils/hisTable'

function formatDueText(diffDays) {
  if (diffDays < -1) return `Venció hace ${Math.abs(diffDays)} días`
  if (diffDays === -1) return 'Venció ayer'
  if (diffDays === 0) return 'Vence hoy'
  if (diffDays === 1) return 'Vence mañana'
  return `Vence en ${diffDays} días`
}

function formatShortDate(value) {
  if (!value) return '—'
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) return `${match[3]}/${match[2]}/${match[1]}`
  return String(value)
}

export function CotizacionesUnificadasCard({
  total = null,
  porEstado = {},
  listasPorEstado = {},
  activasData = { vencidas: [], proximas: [], truncated: false },
  error = '',
  activasError = '',
}) {
  const [filtro, setFiltro] = useState('vencidas')

  const vencidasCount = activasData.vencidas.length
  const proximasCount = activasData.proximas.length
  const adjudicadasCount = porEstado?.adjudicada ?? 0
  const anuladasCount = porEstado?.anulada ?? 0

  const filtros = [
    {
      id: 'vencidas',
      label: 'Vencidas',
      count: `${vencidasCount}${activasData.truncated && vencidasCount > 0 ? '+' : ''}`,
      link: '/cotizaciones?estado=vencido',
      linkLabel: `Ver las ${vencidasCount}${activasData.truncated && vencidasCount > 0 ? '+' : ''} vencidas →`,
    },
    {
      id: 'por_vencer',
      label: 'Por vencer',
      count: `${proximasCount}${activasData.truncated && proximasCount > 0 ? '+' : ''}`,
      link: '/cotizaciones?estado=en_cotizacion',
      linkLabel: 'Ver abiertas →',
    },
    {
      id: 'adjudicada',
      label: 'Adjudicadas',
      count: adjudicadasCount,
      link: '/cotizaciones?estado=adjudicada',
      linkLabel: 'Ver adjudicadas →',
    },
    {
      id: 'anulada',
      label: 'Anuladas',
      count: anuladasCount,
      link: '/cotizaciones?estado=anulada',
      linkLabel: 'Ver anuladas →',
    },
  ]

  const activeFilter = filtros.find((f) => f.id === filtro) ?? filtros[0]
  const isDateFilter = filtro === 'vencidas' || filtro === 'por_vencer'

  const rows =
    filtro === 'vencidas'
      ? activasData.vencidas.slice(0, 5)
      : filtro === 'por_vencer'
        ? activasData.proximas.slice(0, 5)
        : (listasPorEstado?.[filtro] ?? []).slice(0, 5)

  const displayError = isDateFilter ? activasError : error
  const computedTotal =
    typeof total === 'number'
      ? total
      : Object.values(porEstado).reduce((sum, n) => sum + (Number(n) || 0), 0)

  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h2 className="text-base font-semibold text-neutral-900">Cotizaciones</h2>
        <span className="text-xs font-medium text-brand-gray tabular-nums">
          {computedTotal} en total
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {filtros.map((item) => {
          const isActive = item.id === filtro
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setFiltro(item.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer tabular-nums ${
                isActive
                  ? 'bg-neutral-900 text-white border-neutral-900'
                  : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
              }`}
            >
              {item.label} {item.count}
            </button>
          )
        })}
      </div>

      {displayError ? (
        <p className="text-sm text-brand-red py-4">{displayError}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-brand-gray py-6 text-center">
          No hay cotizaciones en esta categoría.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-100">
          {rows.map((cot) => {
            const badge = ESTADO_BADGES[String(cot.estado ?? '')]
            const isOverdue = typeof cot.diffDays === 'number' && cot.diffDays < 0
            const isDueSoon = typeof cot.diffDays === 'number' && cot.diffDays >= 0 && cot.diffDays <= 2

            return (
              <li
                key={cot.id ?? cot.titulo}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  {cot.id ? (
                    <Link
                      to={`/cotizaciones/${cot.id}`}
                      className="block font-medium text-neutral-900 hover:text-brand-red truncate transition-colors"
                    >
                      {cot.titulo || `Cotización #${cot.id}`}
                    </Link>
                  ) : (
                    <span className="block font-medium text-neutral-900 truncate">
                      {cot.titulo || '—'}
                    </span>
                  )}
                  <span className="text-xs text-brand-gray">
                    {badge ? badge.label : cot.estado ?? '—'}
                  </span>
                </div>

                {isDateFilter ? (
                  <span
                    className={`text-xs tabular-nums shrink-0 ${
                      isOverdue
                        ? 'font-semibold text-brand-red'
                        : isDueSoon
                          ? 'font-medium text-amber-700'
                          : 'text-neutral-600'
                    }`}
                  >
                    {formatDueText(cot.diffDays)}
                  </span>
                ) : (
                  <span className="text-xs tabular-nums text-brand-gray shrink-0">
                    {formatShortDate(cot.fecha_limite)}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-3 pt-2 border-t border-neutral-100 flex items-center justify-between gap-2">
        <Link
          to={activeFilter.link}
          className="text-xs font-semibold text-brand-red hover:text-brand-red-dark transition-colors"
        >
          {activeFilter.linkLabel}
        </Link>
        {isDateFilter && activasData.truncated && (
          <span className="text-[11px] text-brand-gray">Primeras 50 por estado</span>
        )}
      </div>
    </div>
  )
}
