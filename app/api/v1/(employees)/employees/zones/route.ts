import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { SetZonesManyEmployeesDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employees/zones  { ids: [...], zoneIds: [...] }
// Affecte plusieurs employés aux mêmes zones (`employee:update`, et `zone:read` pour les désigner) : `zoneIds` **remplace**
// l'affectation de chacun, une liste vide la retire (obligatoire dans la demande, même vide). Un par un.
// Réponse 200 : { success: [ids], fail: [{ id, reason }] }. Un employé refusé (rang supérieur, introuvable) est en `fail`
// sans empêcher les autres ; une zone inconnue (400) refuse toute la demande. Pour un seul employé : `PATCH /employee/[id]` avec `zoneIds`.
export async function POST(request: NextRequest) {
  try {
    const result = await EmployeesServicesImpl.setZonesMany(
      await readJsonBody<SetZonesManyEmployeesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
