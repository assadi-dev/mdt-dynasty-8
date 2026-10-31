import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { SuspendEmployeeDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employee/[id]/suspend  { reason, startedAt?, endedAt }
// Suspend l'employé (`account:suspend`) : son compte est bloqué dès l'appel et ses sessions sont
// fermées. `startedAt` : aujourd'hui (absent) ou un jour passé, jamais le futur ; `endedAt` : une date
// future, ou `null` pour une durée indéterminée, jamais omis. Réponse 200 : l'employé. 409 pour sa
// propre fiche, une fiche sans compte ou un employé déjà suspendu ; 403 pour un rang supérieur.
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/employee/[id]/suspend">
) {
  try {
    const { id } = await ctx.params
    const employee = await EmployeesServicesImpl.suspend(
      id,
      await readJsonBody<SuspendEmployeeDto>(request)
    )
    return NextResponse.json(employee)
  } catch (error) {
    return handleApiError(error)
  }
}
