import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListCatalogDecoratorsDto } from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"

// GET /api/v1/decorators/catalog?page&pageSize&search&orderBy=lastName|createdAt&orderDirection=asc|desc
// **Publique** (aucune session) : la page `/decorators` du catalogue, en projection publique
// `{ id, firstName, lastName, decorationType, photoUrl }` — sans téléphone ni email. `search` ne cherche que dans le prénom,
// le nom et le type de décoration ; tri par défaut : le nom, de A à Z. Une valeur invalide répond 400. Réponse 200 :
// `Paginated<PublicDecorator>`.
export async function GET(request: NextRequest) {
  try {
    const page = await DecoratorsServicesImpl.catalogCollections(
      readSearchParams<ListCatalogDecoratorsDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}
