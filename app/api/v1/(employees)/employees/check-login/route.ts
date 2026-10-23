import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { CheckLoginDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// GET /api/v1/employees/check-login?login=marc.dupont  → 200 { email } si l'identifiant est libre.
// L'identifiant est la partie avant `@` (le domaine est verrouillé). Un identifiant pris répond 409,
// un identifiant invalide 400, avec le message que le formulaire affiche. Ne crée rien ; exige les
// droits de la création (`employee:create` et `account:create`).
export async function GET(request: NextRequest) {
  try {
    const result = await EmployeesServicesImpl.checkLogin(
      readSearchParams<CheckLoginDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
