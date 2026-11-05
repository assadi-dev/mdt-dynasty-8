import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"

// GET /api/v1/property-types/visible
// **Publique** (aucune session) : les types de biens visibles, dans l'ordre d'affichage, réduits à
// `{ id, name }` — le filtre « Type » de la Galerie du catalogue. Réponse 200 : une liste, pas une page.
export async function GET() {
  try {
    return NextResponse.json(await PropertyTypesServicesImpl.visible())
  } catch (error) {
    return handleApiError(error)
  }
}
