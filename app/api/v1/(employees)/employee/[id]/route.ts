import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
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
