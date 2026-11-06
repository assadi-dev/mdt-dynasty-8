import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { FeaturedPropertiesServicesImpl } from "@/features/featured-properties/services"

// GET /api/v1/featured-properties/manage
// `manage-property-exceptions:read` : tous les biens placés, hors ligne et sans photo compris. Réponse 200 : une liste, pas
// une page.
export async function GET() {
  try {
    return NextResponse.json(await FeaturedPropertiesServicesImpl.manage())
  } catch (error) {
    return handleApiError(error)
  }
}
