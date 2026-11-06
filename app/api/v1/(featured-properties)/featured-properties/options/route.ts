import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { FeaturedPropertiesServicesImpl } from "@/features/featured-properties/services"

// GET /api/v1/featured-properties/options
// `manage-property-exceptions:read` : les filtres visibles et les biens en ligne (avec leur catégorie, leur type et leur
// couverture), de A à Z. Réponse 200 : `{ categories, types, properties }`.
export async function GET() {
  try {
    return NextResponse.json(await FeaturedPropertiesServicesImpl.options())
  } catch (error) {
    return handleApiError(error)
  }
}
