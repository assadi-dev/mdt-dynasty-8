import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { GalleryServicesImpl } from "@/features/gallery/services"

// GET /api/v1/gallery/options
// `manage-catalog:read` : de quoi remplir la galerie dans le back-office, les catégories de biens et les biens en ligne
// (avec leur catégorie et leur couverture), de A à Z. Réponse 200 : `{ categories, properties }`.
export async function GET() {
  try {
    return NextResponse.json(await GalleryServicesImpl.options())
  } catch (error) {
    return handleApiError(error)
  }
}
