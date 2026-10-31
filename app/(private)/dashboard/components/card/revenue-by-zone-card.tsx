"use client"

import { motion } from "motion/react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { DASHBOARD } from "@/constants/dashboard"
import { LIST } from "@/constants/list"
import { cn } from "@/lib/utils"

import { useRevenueByZone } from "../../hooks/use-revenue-by-zone"
import { formatDollars, formatShare } from "../../services/dashboard.utils"
import { slideInFromRight } from "./card-motion"

const SKELETON_ROWS = 2

// « Chiffre d'affaires en $ » : la part de chaque zone dans le CA du mois choisi, en barres
// horizontales. La zone qui rapporte le plus est en or, les autres en crème atténuée.
export function RevenueByZoneCard() {
  const {
    month,
    setMonth,
    monthOptions,
    zones,
    leaderKey,
    isEmpty,
    isError,
    isPlaceholder,
    refetch,
  } = useRevenueByZone()

  return (
    <motion.section
      {...slideInFromRight}
      aria-labelledby="revenue-by-zone-title"
      className="flex h-full flex-col gap-[18px] rounded-xl border border-lux-cream/12 bg-lux-surface-1 p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="revenue-by-zone-title"
          className="text-[15px] font-semibold text-lux-cream"
        >
          {DASHBOARD.revenueByZone.title}
        </h2>
        <Select
          items={monthOptions}
          value={month}
          onValueChange={(value) => value && setMonth(value)}
        >
          <SelectTrigger
            size="sm"
            aria-label={DASHBOARD.revenueByZone.month}
            className="h-[30px] rounded-lg border-lux-cream/12 bg-transparent px-2.5 text-xs font-medium text-lux-cream dark:bg-transparent dark:hover:bg-lux-surface-3 [&_svg]:text-lux-muted"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            alignItemWithTrigger={false}
            align="end"
            className="theme-lux ring-lux-cream/12"
          >
            {monthOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isError ? (
        <div
          role="alert"
          className="flex flex-1 flex-col items-start justify-center gap-2"
        >
          <p className="text-sm text-lux-text-soft">{LIST.error.title}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="border-lux-gold/50 bg-transparent text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
          >
            {LIST.error.retry}
          </Button>
        </div>
      ) : isEmpty ? (
        <p className="flex flex-1 items-center text-sm text-lux-muted">
          {DASHBOARD.revenueByZone.empty}
        </p>
      ) : (
        <ul
          aria-busy={zones === undefined || isPlaceholder}
          className={cn(
            "flex flex-col gap-4 transition-opacity",
            isPlaceholder && "opacity-60"
          )}
        >
          {zones === undefined
            ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                <li
                  key={index}
                  aria-hidden="true"
                  className="flex flex-col gap-2"
                >
                  <Skeleton className="h-4 w-2/5 bg-lux-cream/8" />
                  <Skeleton className="h-2.5 w-full rounded-[5px] bg-lux-cream/8" />
                </li>
              ))
            : zones.map((zone) => (
                <li
                  key={zone.key}
                  title={formatDollars(zone.amount)}
                  className="flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-[13px] font-medium text-lux-cream">
                      {zone.label}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-lux-muted tabular-nums">
                      {formatShare(zone.share)}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-2.5 overflow-hidden rounded-[5px] bg-lux-cream/8"
                  >
                    <div
                      className={cn(
                        "h-full rounded-[5px] transition-[width] duration-500 ease-out",
                        zone.key === leaderKey
                          ? "bg-lux-gold"
                          : "bg-lux-cream/30"
                      )}
                      style={{ width: `${zone.share * 100}%` }}
                    />
                  </div>
                </li>
              ))}
        </ul>
      )}

      <p className="mt-auto text-[11.5px] text-lux-muted">
        {DASHBOARD.revenueByZone.note}
      </p>
    </motion.section>
  )
}
