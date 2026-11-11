import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { PropertiesServicesImpl } from "@/features/properties/services"

// GET /api/v1/property/[id]/catalog/similar
// **Publique** (aucune session) : les biens similaires d'un bien, pour la section « Biens similaires » de sa fiche
// (`/properties/[id]`). Une liste de 5 cartes du catalogue au plus (`CatalogProperty` : id, nom, état, couverture ; aucun
// prix), les biens **en ligne** de la même catégorie ou du même type, disponibles ou non, jamais le bien lui-même. `[]`
// quand aucun bien ne correspond. 404 « Bien introuvable. » quand le bien lui-même n'est pas lisible (id mal formé, inconnu,
// supprimé, hors ligne ou sans photo : la même réponse que sa fiche, `GET /property/[id]/catalog`).
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property/[id]/catalog/similar">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await PropertiesServicesImpl.catalogSimilar(id))
  } catch (error) {
    return handleApiError(error)
  }
}
