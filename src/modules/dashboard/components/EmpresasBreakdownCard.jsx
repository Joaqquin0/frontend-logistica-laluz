import { dashboardService } from '@/modules/dashboard/services/dashboardService'

export function EmpresasBreakdownCard({ empresas = [], error = '' }) {
  const rows = empresas
    .map(dashboardService.normalizeEmpresaRow)
    .sort((a, b) => b.total - a.total)

  const maxTotal = rows.reduce((max, item) => Math.max(max, item.total), 0)

  return (
    <div className="bg-white rounded-xl border border-neutral-200 shadow-xs p-5 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">Requerimientos por empresa</h2>
          <p className="text-xs text-brand-gray">Desglose por estado en el periodo seleccionado.</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-neutral-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" />
            Sin autorizar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
            Autorizados
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-neutral-300" />
            Otros
          </span>
        </div>
      </div>

      {error ? (
        <p className="text-sm text-brand-red py-4">{error}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-brand-gray py-6 text-center">
          No hay requerimientos registrados en este periodo.
        </p>
      ) : (
        <div className="space-y-3 overflow-x-auto">
          {rows.map((row) => {
            const widthPct = maxTotal > 0 ? (row.total / maxTotal) * 100 : 0
            const sinAutPct = row.total > 0 ? (row.sinAutorizar / row.total) * 100 : 0
            const autPct = row.total > 0 ? (row.autorizados / row.total) * 100 : 0
            const otrosPct = row.total > 0 ? (row.otros / row.total) * 100 : 0

            return (
              <div key={row.key} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-neutral-800 truncate" title={row.nombre}>
                    {row.nombre}
                  </span>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums text-neutral-600">
                    <span className="text-amber-700" title="Sin autorizar">
                      S: {row.sinAutorizar}
                    </span>
                    <span className="text-emerald-700" title="Autorizados">
                      A: {row.autorizados}
                    </span>
                    <span className="font-semibold text-neutral-900" title="Total">
                      {row.total}
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full flex rounded-full overflow-hidden transition-all duration-300"
                    style={{ width: `${Math.max(widthPct, row.total > 0 ? 2 : 0)}%` }}
                  >
                    {row.sinAutorizar > 0 && (
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${sinAutPct}%` }}
                        title={`Sin autorizar: ${row.sinAutorizar}`}
                      />
                    )}
                    {row.autorizados > 0 && (
                      <div
                        className="h-full bg-emerald-500"
                        style={{ width: `${autPct}%` }}
                        title={`Autorizados: ${row.autorizados}`}
                      />
                    )}
                    {row.otros > 0 && (
                      <div
                        className="h-full bg-neutral-300"
                        style={{ width: `${otrosPct}%` }}
                        title={`Otros estados: ${row.otros}`}
                      />
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
