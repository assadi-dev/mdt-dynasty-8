"use client"

import { useState } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { DASHBOARD } from "@/constants/dashboard"
import type { TransactionCommercialMode } from "@/features/transaction-types/dto/schema"
import { cn } from "@/lib/utils"

import { useFetchActivityByWeekday } from "../../hooks/use-fetch-activity-by-weekday"
import { useFetchDashboardSummary } from "../../hooks/use-fetch-dashboard-summary"
import { formatDollars } from "../../services/dashboard.utils"
import type { WeekdayActivity } from "../../types/dashboard"
import { riseIn } from "./card-motion"
import { CardError, CardHeading, DashboardCard } from "./dashboard-card"

const TEXTS = DASHBOARD.activityByWeekday

const NUMBER_FORMAT = new Intl.NumberFormat("fr-FR")

// Les deux compteurs, avec le mode de commercialisation qu'ils comptent et leur champ du résumé.
const COUNTERS = [
  { mode: "rental", label: TEXTS.rentals, count: "rentals" },
  { mode: "sale", label: TEXTS.sales, count: "sales" },
] as const satisfies readonly {
  mode: TransactionCommercialMode
  label: string
  count: "rentals" | "sales"
}[]

// Le mode que le graphique compte à l'ouverture : les locations (comme l'onglet par défaut du CA par type).
const DEFAULT_MODE: TransactionCommercialMode = "rental"

// Une cellule : libellé au-dessus, nombre en dessous (maquette : 14 px + 27 px, marges 14 et 9).
const COUNTER = "flex w-full flex-col gap-0.5 px-3.5 py-[9px] text-left"

// Hauteur des barres d'attente, en pourcentage de la zone du graphique.
const SKELETON_HEIGHTS = [45, 45, 72, 56, 68, 25, 29]

// Une barre qui n'a rien à montrer reste visible sous la forme d'un trait.
const EMPTY_BAR = "2px"

// Ce que le graphique compte un jour donné : les deux modes, ou celui que l'utilisateur a choisi.
const dayCount = (
  day: WeekdayActivity,
  mode: TransactionCommercialMode | null
) => {
  if (mode === "rental") return day.rentals
  if (mode === "sale") return day.sales
  return day.rentals + day.sales
}

// L'infobulle d'une barre : le nom du jour, puis ce que le graphique compte (« Locations : 3 »). Avec un mode
// choisi, une seule ligne ; sans choix, les deux.
const BUBBLE =
  "w-auto min-w-32 flex-col items-start gap-0.5 rounded-lg bg-foreground! px-[11px] py-2 text-background!"

// Une ligne par mode compté (son nombre de contrats), puis le revenu de ces contrats : les loyers cumulés des
// locations (jusqu'à maintenant) et le prix des ventes, additionnés quand les deux modes comptent.
const AMOUNTS = {
  rental: "rentalsAmount",
  sale: "salesAmount",
} as const satisfies Record<TransactionCommercialMode, keyof WeekdayActivity>

const dayLines = (
  day: WeekdayActivity,
  mode: TransactionCommercialMode | null
) => {
  const counted = COUNTERS.filter(
    (counter) => mode === null || counter.mode === mode
  )
  return [
    ...counted.map((counter) => ({
      label: counter.label,
      value: NUMBER_FORMAT.format(day[counter.count]),
    })),
    {
      label: TEXTS.revenue,
      value: formatDollars(
        counted.reduce((sum, counter) => sum + day[AMOUNTS[counter.mode]], 0)
      ),
    },
  ]
}

// « Total des Ventes et Locations » (maquette `WEgDe`) : les locations et ventes conclues, puis le nombre de
// contrats commencés chaque jour de la semaine. Le jour le plus actif est en or. Sans choix du mois (retiré le
// 01/11/2026) : tous les contrats comptent. Les deux compteurs sont des boutons à bascule : « Locations » (choisi
// à l'ouverture) ou « Ventes » ne garde dans le graphique que ce mode ; cliquer de nouveau sur le compteur actif
// revient aux deux.
export function ActivityByWeekdayCard() {
  const activity = useFetchActivityByWeekday()
  const summary = useFetchDashboardSummary()
  const isError = activity.isError || summary.isError
  const [mode, setMode] = useState<TransactionCommercialMode | null>(
    DEFAULT_MODE
  )

  const counts = activity.data?.map((day) => dayCount(day, mode))
  const peak = counts ? Math.max(...counts) : 0
  const modeLabel = COUNTERS.find((counter) => counter.mode === mode)?.label

  return (
    <DashboardCard
      {...riseIn(2)}
      aria-labelledby="activity-by-weekday-title"
      aria-busy={!activity.data && !isError}
    >
      <CardHeading
        id="activity-by-weekday-title"
        title={TEXTS.title}
        subtitle={
          modeLabel ? `${TEXTS.subtitle} · ${modeLabel}` : TEXTS.subtitle
        }
      />

      {isError ? (
        <CardError
          onRetry={() => {
            activity.refetch()
            summary.refetch()
          }}
        />
      ) : (
        <>
          <ul
            aria-label={TEXTS.filter}
            className="grid grid-cols-2 divide-x divide-foreground/12 overflow-hidden rounded-[10px] border border-foreground/12"
          >
            {COUNTERS.map((counter) => {
              const value = summary.data?.[counter.count]
              const isActive = mode === counter.mode
              return (
                <li key={counter.mode} className="min-w-0">
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setMode(isActive ? null : counter.mode)}
                    className={cn(
                      COUNTER,
                      "cursor-pointer transition-colors outline-none hover:bg-foreground/8 focus-visible:inset-ring-2 focus-visible:inset-ring-ring/60 aria-pressed:bg-primary/16 aria-pressed:hover:bg-primary/20"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[11.5px] leading-[14px] text-muted-foreground",
                        isActive && "text-gold-soft"
                      )}
                    >
                      {counter.label}
                    </span>
                    <span className="text-[22px] leading-[27px] font-bold text-foreground tabular-nums">
                      {value === undefined ? (
                        <Skeleton className="my-0.5 h-6 w-12 bg-foreground/8" />
                      ) : (
                        NUMBER_FORMAT.format(value)
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          <ul
            aria-label={TEXTS.chart}
            className="flex min-h-[150px] flex-1 gap-2.5"
          >
            {TEXTS.weekdays.map((weekday, index) => {
              const day = activity.data?.[index]
              const count = counts?.[index] ?? 0
              const label = (
                <span className="text-center text-[11px] leading-[13px] text-muted-foreground">
                  {weekday.short}
                </span>
              )
              if (!day) {
                return (
                  <li
                    key={weekday.short}
                    className="flex min-w-0 flex-1 flex-col gap-2"
                  >
                    <div className="flex flex-1 items-end">
                      <Skeleton
                        aria-hidden="true"
                        className="w-full rounded-t-[4px] rounded-b-none bg-foreground/8"
                        style={{ height: `${SKELETON_HEIGHTS[index]}%` }}
                      />
                    </div>
                    {label}
                  </li>
                )
              }
              const lines = dayLines(day, mode)
              return (
                <Tooltip key={weekday.short}>
                  <TooltipTrigger
                    render={
                      <li
                        tabIndex={0}
                        aria-label={`${weekday.long} : ${lines.map((line) => `${line.label} ${line.value}`).join(", ")}`}
                        className="flex min-w-0 flex-1 cursor-default flex-col gap-2 rounded-t-[4px] outline-none focus-visible:shadow-lux-focus"
                      />
                    }
                  >
                    <div className="flex flex-1 items-end">
                      <div
                        aria-hidden="true"
                        className={cn(
                          "w-full rounded-t-[4px] transition-[height] duration-500 ease-out",
                          peak > 0 && count === peak
                            ? "bg-primary"
                            : "bg-primary/30"
                        )}
                        style={{
                          height:
                            count === 0
                              ? EMPTY_BAR
                              : `${(count / peak) * 100}%`,
                        }}
                      />
                    </div>
                    {label}
                  </TooltipTrigger>
                  <TooltipContent side="top" className={BUBBLE}>
                    <span className="text-xs font-semibold">
                      {weekday.long}
                    </span>
                    {lines.map((line) => (
                      <span
                        key={line.label}
                        className="text-[11.5px] text-background/75 tabular-nums"
                      >
                        {line.label} : {line.value}
                      </span>
                    ))}
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </ul>
        </>
      )}
    </DashboardCard>
  )
}
