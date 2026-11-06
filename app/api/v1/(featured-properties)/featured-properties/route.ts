import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { PublishFeaturedPropertiesDto } from "@/features/featured-properties/dto/schema"
import { FeaturedPropertiesServicesImpl } from "@/features/featured-properties/services"

// GET /api/v1/featured-properties
// **Publique** (aucune session) : les biens d'exception en ligne et avec une photo, dans l'ordre (le premier est la grande
// carte). Réponse 200 : une liste, pas une page.
export async function GET() {
  try {
    return NextResponse.json(await FeaturedPropertiesServicesImpl.collections())
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/featured-properties  { propertyIds: string[] }
// « Publier » : la liste entière, dans l'ordre, remplacée en une transaction. Réponse 200 : la liste du back-office.
export async function PATCH(request: NextRequest) {
  try {
    return NextResponse.json(
      await FeaturedPropertiesServicesImpl.publish(
        await readJsonBody<PublishFeaturedPropertiesDto>(request)
      )
    )
  } catch (error) {
    return handleApiError(error)
  }
}
