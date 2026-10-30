import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { ChangeRoleManyEmployeesDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employees/role  { ids: [...], roleId }
// Attribue le même grade (rôle du compte) à plusieurs employés (`account:assign-role`), un par un.
// Réponse 200 : { success: [ids], fail: [{ id, reason }] }. Un employé refusé (sa propre fiche, un rang
// supérieur, le dernier Admin, sans compte, introuvable) est en `fail` sans empêcher les autres ; un
// grade inconnu (404) ou trop haut (403) refuse toute la demande.
export async function POST(request: NextRequest) {
  try {
    const result = await EmployeesServicesImpl.changeRoleMany(
      await readJsonBody<ChangeRoleManyEmployeesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
