import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManySaleLocationsDto,
  ListSaleLocationsDto,
} from "@/features/sale-locations/dto/schema"
import { SaleLocationsServicesImpl } from "@/features/sale-locations/services"

// La collection se lit et se supprime au pluriel (`/sale-locations`) ; une location ou vente se crée, se
// lit, se modifie et se supprime au singulier (`/sale-location`).

// GET /api/v1/sale-locations?page&pageSize&search&orderBy&orderDirection&status&commercialMode&transactionTypeId&categoryId&propertyTypeId&clientId&propertyId&sellerId
// `search` : chaque mot doit se retrouver dans le bien, le client (nom, téléphone), le vendeur, le numéro
// de clé ou la facture. `orderBy` : createdAt, total, status, keyNumber, invoiceNumber, property, client
// ou seller. `categoryId` : la catégorie du bien ; `propertyTypeId` : son type (`property_types`). `status` : ongoing, terminated, search, missing ou deceased ; `commercialMode` : rental ou sale.
export async function GET(request: NextRequest) {
  try {
    const page = await SaleLocationsServicesImpl.collections(
      readSearchParams<ListSaleLocationsDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/sale-locations  { ids: [...] }
// Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Un id inconnu ou déjà supprimé est
// en `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await SaleLocationsServicesImpl.deleteMany(
      await readJsonBody<DeleteManySaleLocationsDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
