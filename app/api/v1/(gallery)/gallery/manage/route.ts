import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { GalleryServicesImpl } from "@/features/gallery/services"

// GET /api/v1/gallery/manage
// `manage-catalog:read` : toute la galerie pour le back-office, catégories masquées et biens hors ligne compris. Réponse
// 200 : une liste, pas une page.
export async function GET() {
  try {
    return NextResponse.json(await GalleryServicesImpl.manage())
  } catch (error) {
    return handleApiError(error)
  }
}
