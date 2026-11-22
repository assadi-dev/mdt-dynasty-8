"use client"

import { BuildingIcon, KeyIcon } from "lucide-react"

import { Skeleton } from "@/components/ui/skeleton"
import { DASHBOARD } from "@/constants/dashboard"
import type { TransactionCommercialMode } from "@/features/transaction-types/dto/schema"

import { useFetchLatestTransactions } from "../../hooks/use-fetch-latest-transactions"
import {
  formatDollars,
  formatTransactionDate,
  pluralize,
} from "../../services/dashboard.utils"
import { riseIn } from "./card-motion"
import { CardError, DashboardCard, ScrollableRows } from "./dashboard-card"

const TEXTS = DASHBOARD.latestTransactions

// Une location s'illustre d'une clé, une vente d'un bâtiment (comme les mini indicateurs).
const ICONS = {
  rental: KeyIcon,
  sale: BuildingIcon,
} as const satisfies Record<TransactionCommercialMode, typeof KeyIcon>

// La zone montre cinq lignes (60 px, 8 px entre elles) ; les cinq suivantes s'atteignent en défilant.
const ROW_HEIGHT = 60
const ROW_GAP = 8
const VISIBLE_ROWS = 5
const SKELETON_ROWS = VISIBLE_ROWS

// « Dernières Locations et Ventes » (maquette `mtQYe`) : les opérations les plus récentes, le bien et le type de
// transaction à gauche, le total et la date à droite.
export function LatestTransactionsCard() {
  const { data, isError, refetch } = useFetchLatestTransactions()

  return (
    <DashboardCard
      {...riseIn(3)}
      aria-labelledby="latest-transactions-title"
      aria-busy={!data && !isError}
    >
      <div className="flex min-w-0 flex-col gap-[3px]">
        <h2
          id="latest-transactions-title"
          className="truncate text-base leading-[19px] font-bold text-foreground"
        >
          {TEXTS.title}
        </h2>
        <p className="min-h-[15px] text-[12.5px] leading-[15px] text-muted-foreground">
          {data && data.length > 0
            ? `${data.length} ${pluralize(data.length, TEXTS.count)}`
            : null}
        </p>
      </div>

      <ScrollableRows
        rowHeight={ROW_HEIGHT}
        gap={ROW_GAP}
        visibleRows={VISIBLE_ROWS}
        scrolls={(data?.length ?? 0) > VISIBLE_ROWS}
        labelledBy="latest-transactions-title"
      >
        {isError ? (
          <CardError onRetry={() => refetch()} />
        ) : data?.length === 0 ? (
          <p className="text-sm text-muted-foreground">{TEXTS.empty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {data === undefined
              ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                  <li key={index} aria-hidden="true" className="shrink-0">
                    <Skeleton className="h-[60px] w-full rounded-xl bg-foreground/8" />
                  </li>
                ))
              : data.map((transaction) => {
                  const Icon = ICONS[transaction.commercialMode]
                  return (
                    <li
                      key={transaction.transactionId}
                      className="flex h-[60px] shrink-0 items-center gap-3 rounded-xl bg-background p-3"
                    >
                      <span
                        aria-hidden="true"
                        className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-card text-gold"
                      >
                        <Icon className="size-4" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="truncate text-[13px] leading-4 font-semibold text-foreground">
                          {transaction.propertyName}
                        </p>
                        <p className="truncate text-[11.5px] leading-[14px] text-muted-foreground">
                          {[
                            transaction.transactionTypeName,
                            transaction.propertyTypeName,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-0.5">
                        <p className="text-[13px] leading-4 font-bold text-foreground tabular-nums">
                          {formatDollars(transaction.total)}
                        </p>
                        <time
                          dateTime={transaction.startedAt.toISOString()}
                          className="text-[11px] leading-[13px] whitespace-nowrap text-muted-foreground"
                        >
                          {formatTransactionDate(transaction.startedAt)}
                        </time>
                      </div>
                    </li>
                  )
                })}
          </ul>
        )}
      </ScrollableRows>
    </DashboardCard>
  )
}
