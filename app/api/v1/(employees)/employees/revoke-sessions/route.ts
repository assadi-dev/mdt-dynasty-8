import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { RevokeSessionsManyEmployeesDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employees/revoke-sessions  { ids: [...] }
// Ferme toutes les sessions des comptes de plusieurs employés (`account:revoke-sessions`), un par un.
// Réponse 200 : { success: [ids], fail: [{ id, reason }] }. Un employé refusé (sa propre fiche, un rang
// supérieur, sans compte, introuvable) est en `fail` sans empêcher les autres.
export async function POST(request: NextRequest) {
  try {
    const result = await EmployeesServicesImpl.revokeSessionsMany(
      await readJsonBody<RevokeSessionsManyEmployeesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
