import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employees/revoke-all-sessions  (sans corps)
// « Tout déconnecter » (`account:revoke-sessions`) : ferme les sessions de tous les comptes connectés
// que l'appelant gère (rang inférieur ; un Admin les gère tous), sauf la sienne. Réponse 200 :
// { count } (le nombre de comptes déconnectés).
export async function POST(_request: NextRequest) {
  try {
    return NextResponse.json(await EmployeesServicesImpl.revokeAllSessions())
  } catch (error) {
    return handleApiError(error)
  }
}
