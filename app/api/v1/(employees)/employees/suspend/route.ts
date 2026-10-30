import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { SuspendManyEmployeesDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employees/suspend  { ids: [...], reason, startedAt?, endedAt }
// Suspend plusieurs employés (`account:suspend`), un par un, avec le même motif, le même début et la
// même fin (`null` : durée indéterminée). Réponse 200 : { success: [ids suspendus], fail: [{ id,
// reason }] }. Un employé refusé (sa propre fiche, un rang supérieur, déjà suspendu, sans compte,
// introuvable) est en `fail` sans empêcher la suspension des autres.
export async function POST(request: NextRequest) {
  try {
    const result = await EmployeesServicesImpl.suspendMany(
      await readJsonBody<SuspendManyEmployeesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
