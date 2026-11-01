"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { fetchRevenueByZoneApi } from "../services/dashboard.api"
import { DASHBOARD_STATS } from "../services/dashboard.queries"

export function useFetchRevenueByZone(month: number) {
  return useQuery({
    queryKey: DASHBOARD_STATS.revenueByZone(month),
    queryFn: ({ signal }) => fetchRevenueByZoneApi(month, signal),
    // Pendant le changement de mois, les barres restent (atténuées) au lieu du squelette.
    placeholderData: keepPreviousData,
  })
}
