import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { SetVisibilityManyPropertyCategoriesDto } from "@/features/property-categories/dto/schema"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"

// POST /api/v1/property-categories/visibility  { ids: [...], isVisible: boolean }
// Rend les catégories visibles dans le catalogue (`isVisible: true`) ou les masque (`false`) :
// `property-category:update`. Réponse 200 : { success: [ids mis à jour], fail: [{ id, reason }] }. Un id inconnu ou
// supprimé est en `fail` sans empêcher la mise à jour des autres.
export async function POST(request: NextRequest) {
  try {
    const result = await PropertyCategoriesServicesImpl.setVisibilityMany(
      await readJsonBody<SetVisibilityManyPropertyCategoriesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
