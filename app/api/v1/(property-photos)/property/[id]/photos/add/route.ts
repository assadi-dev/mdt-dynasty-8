import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { AttachPropertyPhotosDto } from "@/features/property-photos/dto/schema"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"

// POST /api/v1/property/[id]/photos/add  { photos: [{ id: <id du média>, isCover? }, …] }
// Ajoute des médias déjà envoyés à la suite des photos du bien ; renvoie la liste (201). La photo
// marquée `isCover` devient la couverture ; sans elle, le bien garde la sienne, ou prend la première
// photo ajoutée s'il n'en a pas.
// 404 bien inconnu, 400 média inconnu ou trop de photos, 409 média déjà parmi les photos.
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/property/[id]/photos/add">
) {
  try {
    const { id } = await ctx.params
    const photos = await PropertyPhotosServicesImpl.attach(
      id,
      await readJsonBody<AttachPropertyPhotosDto>(request)
    )
    return NextResponse.json(photos, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
