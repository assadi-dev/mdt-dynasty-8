import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"

// GET /api/v1/property-categories/visible
// **Publique** (aucune session) : les catégories de biens visibles, dans l'ordre du nom, réduites à `{ id, name }` — le
// filtre « Catégorie » de la Galerie du catalogue. Réponse 200 : une liste, pas une page.
export async function GET() {
  try {
    return NextResponse.json(await PropertyCategoriesServicesImpl.visible())
  } catch (error) {
    return handleApiError(error)
  }
}
