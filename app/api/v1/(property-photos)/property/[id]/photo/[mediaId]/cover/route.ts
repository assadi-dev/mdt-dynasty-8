import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"

// POST /api/v1/property/[id]/photo/[mediaId]/cover  → la liste des photos, la photo choisie passée en première position (la couverture).
// 404 si ce média n'est pas une photo du bien.
export async function POST(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property/[id]/photo/[mediaId]/cover">
) {
  try {
    const { id, mediaId } = await ctx.params
    return NextResponse.json(
      await PropertyPhotosServicesImpl.setCover(id, mediaId)
    )
  } catch (error) {
    return handleApiError(error)
  }
}
