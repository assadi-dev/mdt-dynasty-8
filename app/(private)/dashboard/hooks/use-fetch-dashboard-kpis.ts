"use client"

import { useQuery } from "@tanstack/react-query"

import type {
  DashboardKpis,
  DashboardKpisDto,
} from "@/features/dashboard/dto/schema"

import { fetchDashboardKpisApi } from "../services/dashboard.api"
import { usePeriodQuery } from "./dashboard-period-context"
import { DASHBOARD_STATS } from "../services/dashboard.queries"

// Les indicateurs du tableau de bord. Chaque carte en lit sa part avec `select` : toutes partagent la même clé,
// donc une seule requête part, quel que soit le nombre de cartes. `select` doit être une fonction stable
// (définie hors du composant) pour que le résultat ne soit pas recalculé à chaque rendu. `query` : la période ;
// sans elle, celle que la page a choisie (`DashboardPeriodProvider`), sinon tous les contrats.
export function useFetchDashboardKpis<TData = DashboardKpis>(
  select?: (kpis: DashboardKpis) => TData,
  query?: DashboardKpisDto
) {
  const pagePeriod = usePeriodQuery()
  const period = query ?? pagePeriod
  return useQuery({
    queryKey: DASHBOARD_STATS.kpis(period),
    queryFn: ({ signal }) => fetchDashboardKpisApi(period, signal),
    select,
  })
}
