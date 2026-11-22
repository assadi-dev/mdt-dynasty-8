"use client"

import type { Period } from "@/lib/period"
import { cn } from "@/lib/utils"

import { useActivitySummary } from "../../hooks/use-activities"
import { formatKpiDelta } from "../../services/activities"
import { KPI_META } from "./activity-meta"

const KPI_COUNT = Object.keys(KPI_META).length

const TILE_CLASS_NAME =
  "flex flex-col gap-3 rounded-xl border border-foreground/12 bg-card p-4"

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
      <p role="alert" className={cn(TILE_CLASS_NAME, "text-sm text-muted-foreground")}>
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
                    className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/16 text-gold"
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="text-xs text-muted-foreground">{label}</span>
                </div>
                <p className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
                  {kpi.value}
                </p>
                <p
                  className={cn(
                    "text-xs",
                    kpi.delta !== null && kpi.delta > 0 && "text-gold-soft",
                    (kpi.delta === null || kpi.delta === 0) &&
                      "text-meta",
                    kpi.delta !== null && kpi.delta < 0 && "text-danger-text"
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
