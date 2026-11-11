import { readHttpError } from "@/core/http/http-errors"
import {
  DashboardKpisSchema,
  RevenueByZoneSchema,
  type DashboardKpisDto,
  type DashboardRevenueByZoneDto,
} from "@/features/dashboard/dto/schema"
import { toQueryString } from "@/lib/query-string"

import { DashboardMock, USE_DASHBOARD_MOCK } from "../mocks/dashboard.mock"

// Appelle l'API réelle. Avec `NEXT_PUBLIC_USE_DASHBOARD_MOCK=true` (et dans les tests), `USE_DASHBOARD_MOCK` la
// remplace par des données fictives (`mocks/dashboard.mock.ts`) ; les deux voies renvoient la même forme.
const KPIS_URL = "/api/v1/dashboard/kpis"
const REVENUE_BY_ZONE_URL = "/api/v1/dashboard/revenue-by-zone"

// Sans `query`, tous les contrats comptent. `from` et `to` (AAAA-MM-JJ) bornent les contrats par leur date de
// début. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchDashboardKpisApi = async (
  query: DashboardKpisDto = {},
  signal?: AbortSignal
) => {
  if (USE_DASHBOARD_MOCK) return DashboardMock.kpis(query)
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${KPIS_URL}?${queryString}` : KPIS_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return DashboardKpisSchema.parse(await response.json())
}

// Le chiffre d'affaires par secteur, sur la même période que les indicateurs. `zoneIds` ne garde que ces secteurs :
// la carte n'en passe pas (elle filtre dans la page, pour que son filtre liste toujours tous les secteurs).
export const fetchRevenueByZoneApi = async (
  query: DashboardRevenueByZoneDto = {},
  signal?: AbortSignal
) => {
  if (USE_DASHBOARD_MOCK) return DashboardMock.revenueByZone(query)
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${REVENUE_BY_ZONE_URL}?${queryString}` : REVENUE_BY_ZONE_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return RevenueByZoneSchema.parse(await response.json())
}
