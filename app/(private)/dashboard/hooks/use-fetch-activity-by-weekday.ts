"use client"

import type { DashboardKpis } from "@/features/dashboard/dto/schema"

import { useFetchDashboardKpis } from "./use-fetch-dashboard-kpis"

const selectActivityByWeekday = (kpis: DashboardKpis) => kpis.activityByWeekday

// Les contrats commencés chaque jour de la semaine.
export function useFetchActivityByWeekday() {
  return useFetchDashboardKpis(selectActivityByWeekday)
}
