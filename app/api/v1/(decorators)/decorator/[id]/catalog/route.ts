import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { DecoratorsServicesImpl } from "@/features/decorators/services"

// GET /api/v1/decorator/[id]/catalog
// **Publique** (aucune session) : la fenêtre d'un décorateur de la page `/decorators`, au clic sur sa carte, en projection
// publique `PublicDecoratorDetail` (`{ id, firstName, lastName, decorationType, photoUrl, phone, email, experience,
// averageCreationTime, works: [{ id, url }] }`). 404 « Décorateur introuvable. » pour un id mal formé, inconnu ou supprimé : ces cas ne se
// distinguent pas. À ne pas confondre avec `GET /decorator/[id]`, la fiche du back-office (`decorator:read`).
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/decorator/[id]/catalog">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await DecoratorsServicesImpl.catalogDetail(id))
  } catch (error) {
    return handleApiError(error)
  }
}
