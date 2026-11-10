import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListClientTransactionsDto } from "@/features/transactions/dto/schema"
import { TransactionsServicesImpl } from "@/features/transactions/services"

// GET /api/v1/client/[id]/transactions?page&pageSize&search&orderBy&orderDirection&statuses&commercialMode&transactionTypeIds&zoneIds&categoryId&propertyTypeId&propertyId&sellerId
// Les locations et ventes (les contrats) d'un client, paginées : mêmes paramètres que
// `GET /api/v1/transactions`, sans `clientId` (c'est l'`id` de l'URL). Réponse 200 : `Paginated<Transaction>`,
// dont `total` est le nombre de contrats du client qui correspondent à la recherche et aux filtres. Un client
// inconnu ou sans contrat rend une page vide ; la fiche du client se lit par `GET /api/v1/client/[id]`.
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/client/[id]/transactions">
) {
  try {
    const { id } = await ctx.params
    const page = await TransactionsServicesImpl.collectionsByClient(
      id,
      readSearchParams<ListClientTransactionsDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}
