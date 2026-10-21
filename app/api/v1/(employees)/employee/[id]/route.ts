import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateEmployeeDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// GET /api/v1/employee/[id]  → 404 si l'employé n'existe pas (ou plus).
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/employee/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await EmployeesServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/employee/[id]  { firstName?, lastName?, gender?, phone?, iban?, birthDate?, sectors? }
// Modifie la fiche : seuls les champs envoyés changent (au moins un). Le grade, le mot de passe et
// la photo ont leurs propres routes. Réponse 200 : l'employé modifié.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/employee/[id]">
) {
  try {
    const { id } = await ctx.params
    const employee = await EmployeesServicesImpl.update(
      id,
      await readJsonBody<UpdateEmployeeDto>(request)
    )
    return NextResponse.json(employee)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/employee/[id]  → 204, sans corps. Supprime le compte de connexion de l'employé,
// puis archive sa fiche. 404 si la fiche n'existe pas (ou plus) ; 409 pour sa propre fiche ou le
// dernier Admin ; 403 pour un rang supérieur ou égal au sien.
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/employee/[id]">
) {
  try {
    const { id } = await ctx.params
    await EmployeesServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
