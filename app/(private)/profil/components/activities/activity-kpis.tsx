"use client"

import type { Period } from "@/lib/period"
import { cn } from "@/lib/utils"

import { useActivitySummary } from "../../hooks/use-activities"
import { formatKpiDelta } from "../../services/activities"
import { KPI_META } from "./activity-meta"

const KPI_COUNT = Object.keys(KPI_META).length

const TILE_CLASS_NAME =
  "flex flex-col gap-3 rounded-xl border border-lux-cream/12 bg-lux-surface-1 p-4"

export function ActivityKpis({
  userId,
  period,
}: {
  userId: string
  period: Period
}) {
  const { data, isPending, isError } = useActivitySummary(userId, period)

  if (isError) {
    return (
      <p role="alert" className={cn(TILE_CLASS_NAME, "text-sm text-lux-muted")}>
        Les indicateurs sont momentanément indisponibles.
      </p>
    )
  }

  return (
    <ul
      aria-label="Indicateurs d'activité"
      aria-busy={isPending}
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {isPending
        ? Array.from({ length: KPI_COUNT }, (_, index) => (
            <li
              key={index}
              aria-hidden="true"
              className={cn(TILE_CLASS_NAME, "h-[124px] animate-pulse")}
            />
          ))
        : data.kpis.map((kpi) => {
            const { label, icon: Icon } = KPI_META[kpi.key]
            return (
              <li key={kpi.key} className={TILE_CLASS_NAME}>
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-lg bg-lux-gold/16 text-lux-gold"
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="text-xs text-lux-muted">{label}</span>
                </div>
                <p className="text-3xl font-bold tracking-tight text-lux-cream tabular-nums">
                  {kpi.value}
                </p>
                <p
                  className={cn(
                    "text-xs",
                    kpi.delta !== null && kpi.delta > 0 && "text-lux-gold-soft",
                    (kpi.delta === null || kpi.delta === 0) &&
                      "text-lux-text-dim",
                    kpi.delta !== null && kpi.delta < 0 && "text-lux-alert-soft"
                  )}
                >
                  {formatKpiDelta(kpi.delta)}
                </p>
              </li>
            )
          })}
    </ul>
  )
}
