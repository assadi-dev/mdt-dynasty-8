import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { PropertiesServicesImpl } from "@/features/properties/services"

// GET /api/v1/property/[id]/catalog
// **Publique** (aucune session) : la fiche publique d'un bien (`/properties/[id]`), en projection publique
// `CatalogPropertyDetail` (nom, accroche, description, état, noms du type et de la catégorie, photos ordonnées, vue de
// la carte, prix du mode de commercialisation). 404 « Bien introuvable. » pour un id mal formé, inconnu, supprimé, hors
// ligne ou sans photo : ces cas ne se distinguent pas. À ne pas confondre avec `GET /property/[id]`, la fiche complète
// du back-office (`property:read`).
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property/[id]/catalog">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await PropertiesServicesImpl.catalogDetail(id))
  } catch (error) {
    return handleApiError(error)
  }
}
