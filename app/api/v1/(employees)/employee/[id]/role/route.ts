import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { ChangeRoleDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employee/[id]/role  { roleId }
// Change le grade, donc le rôle du compte de l'employé (`account:assign-role`). Réponse 200 :
// l'employé modifié. 409 pour sa propre fiche, une fiche sans compte ou le dernier Admin.
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/employee/[id]/role">
) {
  try {
    const { id } = await ctx.params
    const employee = await EmployeesServicesImpl.changeRole(
      id,
      await readJsonBody<ChangeRoleDto>(request)
    )
    return NextResponse.json(employee)
  } catch (error) {
    return handleApiError(error)
  }
}
