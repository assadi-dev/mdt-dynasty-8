"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { DASHBOARD } from "@/constants/dashboard"
import { toFullName, toInitials } from "@/lib/full-name"
import { cn } from "@/lib/utils"

import { useFetchTopContributors } from "../../hooks/use-fetch-top-contributors"
import { formatDollars, pluralize } from "../../services/dashboard.utils"
import { riseIn } from "./card-motion"
import {
  CardError,
  CardHeading,
  DashboardCard,
  ScrollableRows,
} from "./dashboard-card"

const TEXTS = DASHBOARD.topContributors
const NOUNS = DASHBOARD.nouns

// La zone montre cinq lignes (52 px, 18 px entre elles) ; les cinq suivantes s'atteignent en défilant. Sa hauteur
// (332 px) est celle de la liste des dernières opérations : la carte la partageait en rangée 3 avec elle, elle est
// maintenant seule en rangée 4 et garde ces mesures.
const ROW_HEIGHT = 52
const ROW_GAP = 18
const VISIBLE_ROWS = 5
const SKELETON_ROWS = VISIBLE_ROWS

// « Top contributions des employés » (maquette `Z0TUx`) : les vendeurs classés par revenu, une barre de leur part
// rapportée au premier (en or, les autres en or atténué), leurs locations et ventes, leur total. Sans le droit
// « stats équipe », l'employé ne voit que lui : le classement n'a qu'une ligne. Le menu « … » de la maquette n'a
// aucune action définie : il n'est pas posé.
export function TopContributorsCard() {
  const { data, isError, refetch } = useFetchTopContributors()
  const leaderAmount = data?.[0]?.amount ?? 0

  return (
    <DashboardCard
      {...riseIn(4)}
      aria-labelledby="top-contributors-title"
      aria-busy={!data && !isError}
    >
      <CardHeading
        id="top-contributors-title"
        title={TEXTS.title}
        subtitle={TEXTS.subtitle}
      />

      <ScrollableRows
        rowHeight={ROW_HEIGHT}
        gap={ROW_GAP}
        visibleRows={VISIBLE_ROWS}
        scrolls={(data?.length ?? 0) > VISIBLE_ROWS}
        labelledBy="top-contributors-title"
      >
        {isError ? (
          <CardError onRetry={() => refetch()} />
        ) : data?.length === 0 ? (
          <p className="text-sm text-muted-foreground">{TEXTS.empty}</p>
        ) : (
          <ol className="flex flex-col gap-[18px]">
            {data === undefined
              ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                  <li
                    key={index}
                    aria-hidden="true"
                    className="flex h-[52px] shrink-0 items-center gap-3"
                  >
                    <Skeleton className="size-9 shrink-0 rounded-full bg-foreground/8" />
                    <Skeleton className="h-7 flex-1 bg-foreground/8" />
                    <Skeleton className="h-4 w-16 bg-foreground/8" />
                  </li>
                ))
              : data.map((contributor, index) => {
                  const fullName = toFullName(contributor)
                  const isLeader = index === 0
                  return (
                    <li
                      key={contributor.employeeId}
                      title={`${fullName} : ${formatDollars(contributor.amount)}`}
                      className="flex h-[52px] shrink-0 items-center gap-3"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold",
                          isLeader
                            ? "bg-primary text-primary-foreground"
                            : "bg-primary/16 text-gold"
                        )}
                      >
                        {toInitials(contributor)}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="truncate text-[13px] leading-4 font-semibold text-foreground">
                            {fullName}
                          </span>
                          <span className="shrink-0 text-[11.5px] leading-[14px] text-muted-foreground">
                            {contributor.rentals}{" "}
                            {pluralize(contributor.rentals, NOUNS.rental)} ·{" "}
                            {contributor.sales}{" "}
                            {pluralize(contributor.sales, NOUNS.sale)}
                          </span>
                        </div>
                        <div
                          aria-hidden="true"
                          className="h-1.5 overflow-hidden rounded-[3px] bg-foreground/8"
                        >
                          <div
                            className={cn(
                              "h-full rounded-[3px] transition-[width] duration-500 ease-out",
                              isLeader ? "bg-primary" : "bg-primary/50"
                            )}
                            style={{
                              width: `${leaderAmount > 0 ? (contributor.amount / leaderAmount) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                      <span className="w-[72px] shrink-0 text-right text-[13px] leading-4 font-bold text-foreground tabular-nums">
                        {formatDollars(contributor.amount)}
                      </span>
                    </li>
                  )
                })}
          </ol>
        )}
      </ScrollableRows>
    </DashboardCard>
  )
}
