import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"

// DELETE /api/v1/property/[id]/photo/[mediaId]  → 204, sans corps.
// Retire la photo (suppression douce, restaurable 30 jours). Si c'était la couverture, la photo
// suivante la devient. 404 si ce média n'est pas une photo du bien, 409 si c'est la dernière photo d'un
// bien en ligne.
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property/[id]/photo/[mediaId]">
) {
  try {
    const { id, mediaId } = await ctx.params
    await PropertyPhotosServicesImpl.remove(id, mediaId)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
