"use client"

import type { DashboardKpis } from "@/features/dashboard/dto/schema"

import { useFetchDashboardKpis } from "./use-fetch-dashboard-kpis"

const selectRevenueByTransactionType = (kpis: DashboardKpis) =>
  kpis.revenueByTransactionType

// Le chiffre d'affaires de chaque type de transaction.
export function useFetchRevenueByTransactionType() {
  return useFetchDashboardKpis(selectRevenueByTransactionType)
}
