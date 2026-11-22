"use client"

import { DollarSignIcon } from "lucide-react"
import { motion } from "motion/react"

import { Skeleton } from "@/components/ui/skeleton"
import { DASHBOARD } from "@/constants/dashboard"

import {
  formatDollars,
  formatRate,
  formatShortDate,
  formatSignedDollars,
} from "../../services/dashboard.utils"
import type { DashboardSummary } from "../../types/dashboard"
import { popIn } from "./card-motion"
import { TrendIcon } from "./trend-icon"

// La carte vedette de la maquette (fond or plein) : le revenu total, son évolution en pourcentage et en
// dollars depuis la date de comparaison.
export function RevenueCard({
  revenue,
}: {
  revenue: DashboardSummary["revenue"] | undefined
}) {
  return (
    <motion.section
      {...popIn(0)}
      aria-label={DASHBOARD.kpis.revenue}
      aria-busy={!revenue}
      className="flex h-full flex-col gap-4 rounded-xl bg-primary p-5 text-primary-foreground"
    >
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="dark grid size-9 shrink-0 place-items-center rounded-[9px] bg-background text-gold-soft"
        >
          <DollarSignIcon className="size-4" />
        </span>
        <h2 className="text-[13.5px] font-medium text-primary-foreground/65">
          {DASHBOARD.kpis.revenue}
        </h2>
      </div>

      <div className="mt-auto flex flex-col gap-4">
        {revenue ? (
          <p className="text-[32px] leading-none font-bold tracking-[-0.8px] tabular-nums">
            {formatDollars(revenue.total)}
          </p>
        ) : (
          <Skeleton className="h-8 w-40 bg-background/16" />
        )}

        {revenue ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="flex items-center gap-1 rounded-md bg-background/16 px-2 py-1 text-[11.5px] font-semibold tabular-nums">
              <TrendIcon rate={revenue.deltaRate} />
              {formatRate(revenue.deltaRate)}
            </span>
            <span className="text-[11.5px] text-primary-foreground/65">
              {formatSignedDollars(revenue.deltaAmount)} {DASHBOARD.kpis.since}{" "}
              {formatShortDate(revenue.since)}
            </span>
          </div>
        ) : (
          <Skeleton className="h-[22px] w-56 bg-background/16" />
        )}
      </div>
    </motion.section>
  )
}
