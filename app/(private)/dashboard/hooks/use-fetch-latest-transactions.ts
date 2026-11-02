"use client"

import type { DashboardKpis } from "@/features/dashboard/dto/schema"

import { useFetchDashboardKpis } from "./use-fetch-dashboard-kpis"

const selectLatestTransactions = (kpis: DashboardKpis) =>
  kpis.latestTransactions

// Les dernières locations et ventes.
export function useFetchLatestTransactions() {
  return useFetchDashboardKpis(selectLatestTransactions)
}
