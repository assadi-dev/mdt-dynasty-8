import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { ReplaceDecoratorWorksDto } from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"

// GET /api/v1/decorator/[id]/works
// Les réalisations du décorateur, dans l'ordre (`decorator:read`). Réponse 200 : `{ id, name, position, url }[]`,
// vide sans réalisation.
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/decorator/[id]/works">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await DecoratorsServicesImpl.listWorks(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/decorator/[id]/works  { mediaIds: string[] }
// La liste **entière** voulue, dans l'ordre (`decorator:update-works`) : les images nouvelles (déjà envoyées dans
// `photos/decorators/works/`) sont ajoutées, les absentes **effacées définitivement** du stockage, `[]` efface tout.
// Réponse 200 : les réalisations. 409 : image d'un autre décorateur ; 502 : effacement incomplet, à rejouer.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/decorator/[id]/works">
) {
  try {
    const { id } = await ctx.params
    const works = await DecoratorsServicesImpl.replaceWorks(
      id,
      await readJsonBody<ReplaceDecoratorWorksDto>(request)
    )
    return NextResponse.json(works)
  } catch (error) {
    return handleApiError(error)
  }
}
