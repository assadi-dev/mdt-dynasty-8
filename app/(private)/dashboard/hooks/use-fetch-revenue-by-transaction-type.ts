"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchRevenueByTransactionTypeApi } from "../services/dashboard.api"
import { DASHBOARD_STATS } from "../services/dashboard.queries"

export function useFetchRevenueByTransactionType() {
  return useQuery({
    queryKey: DASHBOARD_STATS.revenueByTransactionType,
    queryFn: ({ signal }) => fetchRevenueByTransactionTypeApi(signal),
  })
}
