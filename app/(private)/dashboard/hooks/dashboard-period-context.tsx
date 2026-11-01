"use client"

import { createContext, useContext, useMemo } from "react"

import type { DashboardKpisDto } from "@/features/dashboard/dto/schema"

import { NO_PERIOD, type DashboardPeriod } from "../services/dashboard.period"

const DashboardPeriodContext = createContext<DashboardPeriod>(NO_PERIOD)

// La période choisie sur la page, donnée aux cartes : chacune lit ses indicateurs avec `useFetchDashboardKpis`, qui
// la prend d'ici, sans qu'on la passe de carte en carte. Hors du fournisseur : aucune période.
export function DashboardPeriodProvider({
  period,
  children,
}: {
  period: DashboardPeriod
  children: React.ReactNode
}) {
  const { from, to } = period
  const value = useMemo(() => ({ from, to }), [from, to])
  return (
    <DashboardPeriodContext.Provider value={value}>
      {children}
    </DashboardPeriodContext.Provider>
  )
}

export const useDashboardPeriod = () => useContext(DashboardPeriodContext)

// La période au format de l'API (`from` et `to` seulement quand ils existent).
export function usePeriodQuery(): DashboardKpisDto {
  const { from, to } = useDashboardPeriod()
  return useMemo(
    () => ({ ...(from && { from }), ...(to && { to }) }),
    [from, to]
  )
}
