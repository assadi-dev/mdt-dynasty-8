import { readHttpError } from "@/core/http/http-errors"
import {
  DashboardKpisSchema,
  type DashboardKpisDto,
} from "@/features/dashboard/dto/schema"
import { toQueryString } from "@/lib/query-string"

import { DashboardMock, USE_DASHBOARD_MOCK } from "../mocks/dashboard.mock"

// Appelle l'API réelle. Avec `NEXT_PUBLIC_USE_DASHBOARD_MOCK=true` (et dans les tests), `USE_DASHBOARD_MOCK` la
// remplace par des données fictives (`mocks/dashboard.mock.ts`) ; les deux voies renvoient la même forme.
const KPIS_URL = "/api/v1/dashboard/kpis"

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

// Le chiffre d'affaires par secteur. Il n'y a pas encore de route : cet appel rend toujours le mock, quel que soit
// `USE_DASHBOARD_MOCK`. Brancher la route ne touche que cette fonction (et le mock, à retirer).
export const fetchRevenueByZoneApi = async (query: DashboardKpisDto = {}) =>
  DashboardMock.revenueByZone(query)
