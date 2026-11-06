import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListCatalogDecoratorsDto } from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"

// GET /api/v1/decorators/catalog?page&pageSize
// **Publique** (aucune session) : la page `/decorators` du catalogue, du plus récent au plus ancien, en projection publique
// `{ id, firstName, lastName, decorationType, photoUrl }` — sans téléphone ni email. Réponse 200 :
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
