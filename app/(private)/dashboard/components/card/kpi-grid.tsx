"use client"

import {
  BuildingIcon,
  CalendarDaysIcon,
  KeyIcon,
  UsersIcon,
} from "lucide-react"

import { DASHBOARD } from "@/constants/dashboard"
import { cn } from "@/lib/utils"

import { useDashboardPeriod } from "../../hooks/dashboard-period-context"
import { useCurrentMinute } from "../../hooks/use-current-minute"
import {
  formatDayLabel,
  formatRate,
  formatTime,
  toIsoWeek,
} from "../../services/dashboard.utils"
import type { DashboardSummary } from "../../types/dashboard"
import { KpiTile } from "./kpi-tile"
import { hasPeriod } from "../../services/dashboard.period"
import { TrendIcon } from "./trend-icon"

const NUMBER_FORMAT = new Intl.NumberFormat("fr-FR")

const SUB = "shrink-0 text-[11.5px] text-lux-muted"

// Les quatre mini indicateurs, deux par deux : locations et ventes, total des clients et son
// évolution, puis la semaine en cours et l'heure (horloge du lecteur, sans donnée serveur).
export function KpiGrid({
  summary,
}: {
  summary: DashboardSummary | undefined
}) {
  const now = useCurrentMinute()
  // Avec une période, les compteurs ne sont plus « au total ».
  const scope = hasPeriod(useDashboardPeriod())
    ? DASHBOARD.kpis.inPeriod
    : DASHBOARD.kpis.total

  return (
    <ul
      aria-label={DASHBOARD.kpis.label}
      className="grid h-full grid-cols-2 gap-3 sm:gap-4"
    >
      <KpiTile
        index={1}
        icon={KeyIcon}
        label={DASHBOARD.kpis.rentals}
        value={summary && NUMBER_FORMAT.format(summary.rentals)}
        aside={<span className={SUB}>{scope}</span>}
      />
      <KpiTile
        index={2}
        icon={BuildingIcon}
        label={DASHBOARD.kpis.sales}
        value={summary && NUMBER_FORMAT.format(summary.sales)}
        aside={<span className={SUB}>{scope}</span>}
      />
      <KpiTile
        index={3}
        icon={UsersIcon}
        label={DASHBOARD.kpis.clients}
        value={summary && NUMBER_FORMAT.format(summary.clients.total)}
        aside={
          summary && (
            <span
              className={cn(
                "flex shrink-0 items-center gap-[3px] text-[11.5px] font-semibold tabular-nums",
                summary.clients.deltaRate < 0
                  ? "text-lux-alert-soft"
                  : "text-lux-gold"
              )}
            >
              {formatRate(summary.clients.deltaRate)}
              <TrendIcon rate={summary.clients.deltaRate} />
            </span>
          )
        }
      />
      <KpiTile
        index={4}
        icon={CalendarDaysIcon}
        label={
          now ? `${DASHBOARD.kpis.week} ${toIsoWeek(now)}` : DASHBOARD.kpis.week
        }
        value={
          now ? (
            <time dateTime={now.toISOString()}>{formatTime(now)}</time>
          ) : undefined
        }
        aside={
          now && (
            <span className={cn(SUB, "truncate")}>{formatDayLabel(now)}</span>
          )
        }
      />
    </ul>
  )
}
