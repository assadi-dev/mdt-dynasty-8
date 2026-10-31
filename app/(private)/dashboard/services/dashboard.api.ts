import { DashboardMock } from "../mocks/dashboard.mock"

// Pas encore de route `/api/v1/dashboard…` : les fonctions lisent le mock. Le jour où la feature
// `dashboard/` existera, seul ce fichier passera au `fetch` (même forme de retour).

export const fetchDashboardSummaryApi = async (_signal?: AbortSignal) =>
  DashboardMock.summary()

export const fetchRevenueByZoneApi = async (
  month: number,
  _signal?: AbortSignal
) => DashboardMock.revenueByZone(month)
