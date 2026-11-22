"use client"

import { MapPinIcon } from "lucide-react"

import { DataTableMultiSelectFilter } from "@/components/shared/DataTable/data-table-multi-select-filter"
import { Skeleton } from "@/components/ui/skeleton"
import { DASHBOARD } from "@/constants/dashboard"
import { cn } from "@/lib/utils"

import {
  useRevenueByZone,
  type ZoneRevenueView,
} from "../../hooks/use-revenue-by-zone"
import { formatDollars, formatShare } from "../../services/dashboard.utils"
import { riseIn } from "./card-motion"
import { CardError, DashboardCard } from "./dashboard-card"

const SKELETON_ROWS = 3

const TEXTS = DASHBOARD.revenueByZone

// Les barres : une par secteur affiché, son total en dollars et sa part dans le CA de tous les secteurs. Le secteur
// qui rapporte le plus est en or, les autres en crème atténuée (comme la carte du CA par type). `revenue` absent :
// squelette.
function ZoneRevenueBars({
  revenue,
}: {
  revenue: ZoneRevenueView | undefined
}) {
  if (revenue?.isEmpty) {
    return <p className="text-sm text-muted-foreground">{TEXTS.empty}</p>
  }

  return (
    <ul aria-busy={revenue === undefined} className="flex flex-col gap-3.5">
      {revenue === undefined
        ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <li key={index} aria-hidden="true" className="flex flex-col gap-2">
              <Skeleton className="h-4 w-2/5 bg-foreground/8" />
              <Skeleton className="h-2.5 w-full rounded-[5px] bg-foreground/8" />
            </li>
          ))
        : revenue.items.map((zone) => (
            <li key={zone.zoneId} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-[13px] font-medium text-foreground">
                  {zone.name}
                </span>
                <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                  <span className="text-[13px] font-semibold text-foreground">
                    {formatDollars(zone.amount)}
                  </span>
                  <span className="min-w-9 text-right text-xs font-semibold text-muted-foreground">
                    {formatShare(zone.share)}
                  </span>
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-2.5 overflow-hidden rounded-[5px] bg-foreground/8"
              >
                <div
                  className={cn(
                    "h-full rounded-[5px] transition-[width] duration-500 ease-out",
                    zone.zoneId === revenue.leaderId
                      ? "bg-primary"
                      : "bg-foreground/30"
                  )}
                  style={{ width: `${zone.share * 100}%` }}
                />
              </div>
            </li>
          ))}
    </ul>
  )
}

// « Chiffre d'affaires par secteur » : le total de chaque secteur (zone). Le filtre à choix multiple liste les
// secteurs disponibles ; aucun choix = tous les secteurs. Le CA est celui des contrats dont la marge a ce secteur.
export function RevenueByZoneCard() {
  const { options, zoneIds, setZoneIds, revenue, isPending, isError, refetch } =
    useRevenueByZone()

  return (
    <DashboardCard {...riseIn(1)} aria-labelledby="revenue-by-zone-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="revenue-by-zone-title"
          className="text-[15px] font-semibold text-foreground"
        >
          {TEXTS.title}
        </h2>
        <DataTableMultiSelectFilter
          label={TEXTS.filter.label}
          allLabel={TEXTS.filter.all}
          searchPlaceholder={TEXTS.filter.search}
          emptyText={TEXTS.filter.empty}
          icon={MapPinIcon}
          options={options}
          value={zoneIds}
          onValueChange={setZoneIds}
          disabled={isPending || isError}
          className="h-[30px] rounded-lg text-xs"
        />
      </div>

      {isError ? (
        <CardError onRetry={() => refetch()} />
      ) : (
        <ZoneRevenueBars revenue={revenue} />
      )}

      {/* La carte partage sa rangée avec les annonces (la vidéo), bien plus hautes que quelques barres : la note reste
          en bas de la carte, comme dans la carte du CA par type. */}
      <p className="mt-auto text-[11.5px] text-muted-foreground">{TEXTS.note}</p>
    </DashboardCard>
  )
}
