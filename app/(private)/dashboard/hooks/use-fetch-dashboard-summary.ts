"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchDashboardSummaryApi } from "../services/dashboard.api"
import { DASHBOARD_STATS } from "../services/dashboard.queries"

export function useFetchDashboardSummary() {
  return useQuery({
    queryKey: DASHBOARD_STATS.summary,
    queryFn: ({ signal }) => fetchDashboardSummaryApi(signal),
  })
}
