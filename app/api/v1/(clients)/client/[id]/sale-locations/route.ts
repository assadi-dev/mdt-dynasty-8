import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListClientSaleLocationsDto } from "@/features/sale-locations/dto/schema"
import { SaleLocationsServicesImpl } from "@/features/sale-locations/services"

// GET /api/v1/client/[id]/sale-locations?page&pageSize&search&orderBy&orderDirection&status&commercialMode&transactionTypeId&categoryId&propertyTypeId&propertyId&sellerId
// Les locations et ventes (les contrats) d'un client, paginées : mêmes paramètres que
// `GET /api/v1/sale-locations`, sans `clientId` (c'est l'`id` de l'URL). Réponse 200 : `Paginated<SaleLocation>`,
// dont `total` est le nombre de contrats du client qui correspondent à la recherche et aux filtres. Un client
// inconnu ou sans contrat rend une page vide ; la fiche du client se lit par `GET /api/v1/client/[id]`.
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/client/[id]/sale-locations">
) {
  try {
    const { id } = await ctx.params
    const page = await SaleLocationsServicesImpl.collectionsByClient(
      id,
      readSearchParams<ListClientSaleLocationsDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}
