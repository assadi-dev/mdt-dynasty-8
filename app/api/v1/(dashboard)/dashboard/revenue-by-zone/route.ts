import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { DashboardRevenueByZoneDto } from "@/features/dashboard/dto/schema"
import { DashboardServicesImpl } from "@/features/dashboard/services"

// GET /api/v1/dashboard/revenue-by-zone?from=2026-11-01&to=2026-11-30&zoneIds=a,b
// Le chiffre d'affaires de chaque secteur (zone) : { zones: [{ zoneId, name, amount }] }, en dollars, par ordre
// alphabétique. C'est le revenu des contrats dont la marge (type de transaction) a ce secteur, calculé comme le
// revenu total de `/dashboard/kpis` ; les contrats dont la marge n'a pas de secteur ne figurent dans aucun.
// `from` et `to`, facultatifs, bornent les contrats par leur date de début (`startedAt`), jours compris
// (AAAA-MM-JJ, heure du serveur) ; `zoneIds` (`a,b` : l'un ou l'autre) ne garde que ces secteurs. Une valeur absente
// ne limite pas. Session seulement, comme `/dashboard/kpis` : le périmètre dépend du droit
// `dashboard:read-team-stats` (l'agence entière, ou les seules ventes de l'employé).
export async function GET(request: NextRequest) {
  try {
    return NextResponse.json(
      await DashboardServicesImpl.revenueByZone(
        readSearchParams<DashboardRevenueByZoneDto>(request)
      )
    )
  } catch (error) {
    return handleApiError(error)
  }
}
