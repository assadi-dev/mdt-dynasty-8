import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"

// Les photos d'un bien : la collection se lit au pluriel (`/photos`), une photo se retire et se
// choisit comme couverture au singulier (`/photo/[mediaId]`). L'id d'une photo est celui de son média.
// Ajouter et réordonner sont des actions de la collection (`/photos/add`, `/photos/order`).

// GET /api/v1/property/[id]/photos  → les photos actives, dans l'ordre :
// [{ id, name, position, url? }] (la première est la couverture). 404 si le bien n'existe pas.
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property/[id]/photos">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await PropertyPhotosServicesImpl.list(id))
  } catch (error) {
    return handleApiError(error)
  }
}
