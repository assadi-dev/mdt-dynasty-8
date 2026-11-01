import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { DashboardKpisDto } from "@/features/dashboard/dto/schema"
import { DashboardServicesImpl } from "@/features/dashboard/services"

// GET /api/v1/dashboard/kpis?from=2026-11-01&to=2026-11-30
// Les indicateurs du tableau de bord : { summary, revenueByTransactionType } (montants en dollars,
// pourcentages en fractions). `from` et `to`, facultatifs, bornent les contrats par leur date de début
// (`startedAt`), jours compris (AAAA-MM-JJ, heure du serveur) ; une borne absente ne limite pas, sans aucune
// tous les contrats comptent. Session seulement : tout compte connecté y a accès, quel que soit son rôle. Le
// périmètre dépend du droit `dashboard:read-team-stats` : avec lui l'agence entière, sans lui les seules
// transactions que l'employé a vendues.
export async function GET(request: NextRequest) {
  try {
    return NextResponse.json(
      await DashboardServicesImpl.kpis(
        readSearchParams<DashboardKpisDto>(request)
      )
    )
  } catch (error) {
    return handleApiError(error)
  }
}
