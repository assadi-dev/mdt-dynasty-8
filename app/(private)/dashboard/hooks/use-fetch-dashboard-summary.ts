"use client"

import type { DashboardKpis } from "@/features/dashboard/dto/schema"

import { useFetchDashboardKpis } from "./use-fetch-dashboard-kpis"

const selectSummary = (kpis: DashboardKpis) => kpis.summary

// Le revenu total, les locations, les ventes et les clients.
export function useFetchDashboardSummary() {
  return useFetchDashboardKpis(selectSummary)
}
