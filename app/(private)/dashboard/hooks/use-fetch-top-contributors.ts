"use client"

import type { DashboardKpis } from "@/features/dashboard/dto/schema"

import { useFetchDashboardKpis } from "./use-fetch-dashboard-kpis"

const selectTopContributors = (kpis: DashboardKpis) => kpis.topContributors

// Le classement des vendeurs par revenu.
export function useFetchTopContributors() {
  return useFetchDashboardKpis(selectTopContributors)
}
