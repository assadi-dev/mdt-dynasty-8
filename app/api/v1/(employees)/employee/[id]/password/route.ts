import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employee/[id]/password  (sans corps)
// Remplace le mot de passe du compte de l'employé par un mot de passe généré (`account:reset-password`)
// et ferme ses sessions. Réponse 200 : `{ temporaryPassword }`, à montrer une seule fois. 409 pour une
// fiche sans compte ou sa propre fiche (« Mon profil ») ; 404 si la fiche n'existe pas ; 403 pour un
// rang supérieur ou égal au sien.
export async function POST(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/employee/[id]/password">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await EmployeesServicesImpl.changePassword(id))
  } catch (error) {
    return handleApiError(error)
  }
}
