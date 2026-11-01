"use client"

import { motion } from "motion/react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DASHBOARD } from "@/constants/dashboard"
import { LIST } from "@/constants/list"
import type { TransactionCommercialMode } from "@/features/transaction-types/dto/schema"
import { cn } from "@/lib/utils"

import {
  useRevenueByTransactionType,
  type ModeRevenue,
} from "../../hooks/use-revenue-by-transaction-type"
import { formatDollars, formatShare } from "../../services/dashboard.utils"
import { slideInFromRight } from "./card-motion"

const SKELETON_ROWS = 3

const TEXTS = DASHBOARD.revenueByTransactionType

const MODES = ["rental", "sale"] as const satisfies TransactionCommercialMode[]

// Les barres d'un mode : une par type de transaction, sa part dans le CA du mode. Le type qui rapporte le
// plus est en or, les autres en crème atténuée. `revenue` absent : squelette.
function ModeRevenueBars({ revenue }: { revenue: ModeRevenue | undefined }) {
  if (revenue?.isEmpty) {
    return <p className="text-sm text-lux-muted">{TEXTS.empty}</p>
  }

  return (
    <ul aria-busy={revenue === undefined} className="flex flex-col gap-3.5">
      {revenue === undefined
        ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <li key={index} aria-hidden="true" className="flex flex-col gap-2">
              <Skeleton className="h-4 w-2/5 bg-lux-cream/8" />
              <Skeleton className="h-2.5 w-full rounded-[5px] bg-lux-cream/8" />
            </li>
          ))
        : revenue.items.map((type) => (
            <li
              key={type.transactionTypeId}
              title={formatDollars(type.amount)}
              className="flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-[13px] font-medium text-lux-cream">
                  {type.name}
                </span>
                <span className="shrink-0 text-xs font-semibold text-lux-muted tabular-nums">
                  {formatShare(type.share)}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-2.5 overflow-hidden rounded-[5px] bg-lux-cream/8"
              >
                <div
                  className={cn(
                    "h-full rounded-[5px] transition-[width] duration-500 ease-out",
                    type.transactionTypeId === revenue.leaderId
                      ? "bg-lux-gold"
                      : "bg-lux-cream/30"
                  )}
                  style={{ width: `${type.share * 100}%` }}
                />
              </div>
            </li>
          ))}
    </ul>
  )
}

// « Chiffre d'affaires en $ » du mois en cours, par type de transaction. Deux onglets séparent les
// locations des ventes : chacun montre les types de son mode et leur part dans le CA de ce mode.
export function RevenueByTransactionTypeCard() {
  const { mode, setMode, byMode, isError, refetch } =
    useRevenueByTransactionType()

  return (
    <motion.section
      {...slideInFromRight}
      aria-labelledby="revenue-by-transaction-type-title"
      className="flex h-full flex-col gap-[18px] rounded-xl border border-lux-cream/12 bg-lux-surface-1 p-5"
    >
      <Tabs
        value={mode}
        onValueChange={(next) => setMode(next as TransactionCommercialMode)}
        className="flex-1 gap-[18px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="revenue-by-transaction-type-title"
            className="text-[15px] font-semibold text-lux-cream"
          >
            {TEXTS.title}
          </h2>
          <TabsList
            aria-label={TEXTS.modes.label}
            className="h-[30px] gap-0.5 rounded-lg border border-lux-cream/12 bg-transparent p-0.5 group-data-horizontal/tabs:h-[30px]"
          >
            {MODES.map((value) => (
              <TabsTrigger
                key={value}
                value={value}
                className="h-full rounded-md px-2.5 text-xs font-medium text-lux-muted hover:text-lux-cream data-active:bg-lux-cream/8 data-active:font-semibold data-active:text-lux-cream dark:data-active:border-transparent dark:data-active:bg-lux-cream/8 dark:data-active:text-lux-cream"
              >
                {TEXTS.modes[value]}
              </TabsTrigger>
            ))}
          </TabsList>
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
        ) : (
          MODES.map((value) => (
            <TabsContent key={value} value={value}>
              <ModeRevenueBars revenue={byMode?.[value]} />
            </TabsContent>
          ))
        )}
      </Tabs>

      <p className="text-[11.5px] text-lux-muted">{TEXTS.note}</p>
    </motion.section>
  )
}
