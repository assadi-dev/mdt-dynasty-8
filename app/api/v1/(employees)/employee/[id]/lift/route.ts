import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employee/[id]/lift  (sans corps)
// Lève la suspension en cours de l'employé (`account:unsuspend`) : sa fin est ramenée à maintenant, son
// compte se rouvre aussitôt. Réponse 200 : l'employé. 409 pour une fiche sans compte ou un employé pas
// suspendu ; 404 si la fiche n'existe pas ; 403 pour un rang supérieur ou égal au sien.
export async function POST(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/employee/[id]/lift">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await EmployeesServicesImpl.lift(id))
  } catch (error) {
    return handleApiError(error)
  }
}
