import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { LiftManyEmployeesDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employees/lift  { ids: [...] }
// Lève la suspension de plusieurs employés (`account:unsuspend`), un par un. Réponse 200 :
// { success: [ids rouverts], fail: [{ id, reason }] }. Un employé refusé (pas suspendu, sans compte,
// un rang supérieur, introuvable) est en `fail` sans empêcher la levée des autres.
export async function POST(request: NextRequest) {
  try {
    const result = await EmployeesServicesImpl.liftMany(
      await readJsonBody<LiftManyEmployeesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
