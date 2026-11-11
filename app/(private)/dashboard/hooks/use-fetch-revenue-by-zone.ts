"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchRevenueByZoneApi } from "../services/dashboard.api"
import { DASHBOARD_STATS } from "../services/dashboard.queries"
import { usePeriodQuery } from "./dashboard-period-context"

// Le chiffre d'affaires de chaque secteur, sur la période de la page (`DashboardPeriodProvider`). Rend tous les
// secteurs : c'est la carte qui filtre, et qui en tire les choix de son filtre.
export function useFetchRevenueByZone() {
  const period = usePeriodQuery()
  return useQuery({
    queryKey: DASHBOARD_STATS.revenueByZone(period),
    queryFn: ({ signal }) => fetchRevenueByZoneApi(period, signal),
  })
}
