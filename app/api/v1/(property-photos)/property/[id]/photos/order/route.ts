import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { ReorderPropertyPhotosDto } from "@/features/property-photos/dto/schema"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"

// POST /api/v1/property/[id]/photos/order  { ids: [...] }
// Pose l'ordre : `ids` reprend toutes les photos du bien, chacune une fois. Renvoie la liste. 400 si
// l'ordre ne correspond pas aux photos du bien.
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/property/[id]/photos/order">
) {
  try {
    const { id } = await ctx.params
    const photos = await PropertyPhotosServicesImpl.reorder(
      id,
      await readJsonBody<ReorderPropertyPhotosDto>(request)
    )
    return NextResponse.json(photos)
  } catch (error) {
    return handleApiError(error)
  }
}
