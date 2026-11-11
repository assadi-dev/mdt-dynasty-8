import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListCatalogPropertiesDto } from "@/features/properties/dto/schema"
import { PropertiesServicesImpl } from "@/features/properties/services"

// GET /api/v1/properties/catalog?page&pageSize&search&typeId&categoryId&isAvailable&orderBy&orderDirection
// **Publique** (aucune session) : le catalogue public (`/properties`), les seuls biens en ligne avec une photo, en
// projection publique `{ id, name, status, coverUrl }`. `orderBy` : createdAt | name. Réponse 200 :
// `Paginated<CatalogProperty>` + `availableTotal` (les disponibles parmi les résultats).
export async function GET(request: NextRequest) {
  try {
    const page = await PropertiesServicesImpl.catalogCollections(
      readSearchParams<ListCatalogPropertiesDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}
