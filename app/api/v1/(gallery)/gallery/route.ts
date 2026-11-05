import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { PublishGalleryDto } from "@/features/gallery/dto/schema"
import { GalleryServicesImpl } from "@/features/gallery/services"

// GET /api/v1/gallery
// **Publique** (aucune session) : les catégories visibles de la galerie et leurs premiers biens en ligne, dans l'ordre.
// Réponse 200 : une liste, pas une page.
export async function GET() {
  try {
    return NextResponse.json(await GalleryServicesImpl.collections())
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/gallery  { categories: [{ categoryId, isVisible?, propertyIds }] }
// « Publier la galerie » : la galerie entière, dans l'ordre, remplacée en une transaction. Réponse 200 : la galerie du
// back-office.
export async function PATCH(request: NextRequest) {
  try {
    return NextResponse.json(
      await GalleryServicesImpl.publish(
        await readJsonBody<PublishGalleryDto>(request)
      )
    )
  } catch (error) {
    return handleApiError(error)
  }
}
