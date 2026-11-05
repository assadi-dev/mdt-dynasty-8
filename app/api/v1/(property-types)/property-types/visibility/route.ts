import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { SetVisibilityManyPropertyTypesDto } from "@/features/property-types/dto/schema"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"

// POST /api/v1/property-types/visibility  { ids: [...], isVisible: boolean }
// Rend les types visibles dans le catalogue (`isVisible: true`) ou les masque (`false`) : `property-type:update`.
// Réponse 200 : { success: [ids mis à jour], fail: [{ id, reason }] }. Un id inconnu ou supprimé est en `fail`
// sans empêcher la mise à jour des autres. À ne pas confondre avec `GET /property-types/visible`, la liste
// publique des types visibles.
export async function POST(request: NextRequest) {
  try {
    const result = await PropertyTypesServicesImpl.setVisibilityMany(
      await readJsonBody<SetVisibilityManyPropertyTypesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
