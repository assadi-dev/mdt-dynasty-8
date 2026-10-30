import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employee/[id]/revoke-sessions  (sans corps)
// Ferme toutes les sessions du compte de l'employé, sur tous ses appareils (`account:revoke-sessions`) ;
// son mot de passe ne change pas. Réponse 204, sans corps. 409 pour une fiche sans compte ou sa propre
// fiche (« Mon profil ») ; 404 si la fiche n'existe pas ; 403 pour un rang supérieur ou égal au sien.
export async function POST(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/employee/[id]/revoke-sessions">
) {
  try {
    const { id } = await ctx.params
    await EmployeesServicesImpl.revokeSessions(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
