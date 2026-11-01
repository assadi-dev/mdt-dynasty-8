"use client"

import { motion } from "motion/react"

import { ListError } from "@/components/shared/ListStates/list-states"

import { useFetchDashboardSummary } from "../hooks/use-fetch-dashboard-summary"
import { popIn } from "./card/card-motion"
import { KpiGrid } from "./card/kpi-grid"
import { RevenueByTransactionTypeCard } from "./card/revenue-by-transaction-type-card"
import { RevenueCard } from "./card/revenue-card"

// Le tableau de bord (maquette « BO Dashboard V4 - Opérationnel », `gdau6`). Première rangée : le
// revenu total (carte or), les quatre mini indicateurs et le chiffre d'affaires par type de transaction. Trois colonnes
// sur grand écran (proportions de la maquette), deux sur tablette (le CA passe dessous), une sur mobile.
// Entrée : les cartes grandissent l'une après l'autre, puis le CA glisse de la droite (`card-motion.ts`).
export function DashboardPageClient() {
  const summary = useFetchDashboardSummary()

  return (
    <div className="flex flex-col gap-5">
      {/* Le CA part de la droite : sans `overflow-x-clip`, la page défilerait le temps de son entrée. */}
      <div className="grid gap-4 overflow-x-clip lg:grid-cols-2 xl:grid-cols-[minmax(0,300fr)_minmax(0,416fr)_minmax(0,380fr)]">
        {summary.isError ? (
          <motion.div {...popIn(0)} className="lg:col-span-2 xl:col-span-2">
            <ListError onRetry={() => summary.refetch()} />
          </motion.div>
        ) : (
          <>
            <RevenueCard revenue={summary.data?.revenue} />
            <KpiGrid summary={summary.data} />
          </>
        )}
        <div className="lg:col-span-2 xl:col-span-1">
          <RevenueByTransactionTypeCard />
        </div>
      </div>
    </div>
  )
}
