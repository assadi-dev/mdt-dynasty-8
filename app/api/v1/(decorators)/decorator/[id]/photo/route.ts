import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateDecoratorPhotoDto } from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"

// PATCH /api/v1/decorator/[id]/photo  { photoId: string | null }
// Pose une photo déjà envoyée (`photoId`, l'id du média rendu par la route d'envoi) ou la retire (`null`).
// L'ancienne photo est supprimée du stockage. Réponse 200 : le décorateur.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/decorator/[id]/photo">
) {
  try {
    const { id } = await ctx.params
    const decorator = await DecoratorsServicesImpl.updatePhoto(
      id,
      await readJsonBody<UpdateDecoratorPhotoDto>(request)
    )
    return NextResponse.json(decorator)
  } catch (error) {
    return handleApiError(error)
  }
}
