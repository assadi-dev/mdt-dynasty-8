"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"

import { useFetchDashboardSummary } from "../hooks/use-fetch-dashboard-summary"
import { KpiGrid } from "./card/kpi-grid"
import { RevenueByZoneCard } from "./card/revenue-by-zone-card"
import { RevenueCard } from "./card/revenue-card"

// Le tableau de bord (maquette « BO Dashboard V4 - Opérationnel », `gdau6`). Première rangée : le
// revenu total (carte or), les quatre mini indicateurs et le chiffre d'affaires par zone. Trois colonnes
// sur grand écran (proportions de la maquette), deux sur tablette (le CA passe dessous), une sur mobile.
export function DashboardPageClient() {
  const summary = useFetchDashboardSummary()

  return (
    <Reveal className="flex flex-col gap-5" bare>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,300fr)_minmax(0,416fr)_minmax(0,380fr)]">
        {summary.isError ? (
          <RevealItem className="lg:col-span-2 xl:col-span-2">
            <ListError onRetry={() => summary.refetch()} />
          </RevealItem>
        ) : (
          <>
            <RevealItem>
              <RevenueCard revenue={summary.data?.revenue} />
            </RevealItem>
            <RevealItem>
              <KpiGrid summary={summary.data} />
            </RevealItem>
          </>
        )}
        <RevealItem className="lg:col-span-2 xl:col-span-1">
          <RevenueByZoneCard />
        </RevealItem>
      </div>
    </Reveal>
  )
}
