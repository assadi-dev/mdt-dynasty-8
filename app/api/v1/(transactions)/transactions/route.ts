import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyTransactionsDto,
  ListTransactionsDto,
} from "@/features/transactions/dto/schema"
import { TransactionsServicesImpl } from "@/features/transactions/services"

// La collection se lit et se supprime au pluriel (`/transactions`) ; une location ou vente se crée, se
// lit, se modifie et se supprime au singulier (`/transaction`).

// GET /api/v1/transactions?page&pageSize&search&orderBy&orderDirection&statuses&commercialMode&transactionTypeIds&zoneIds&categoryId&propertyTypeId&clientId&propertyId&sellerId
// `search` : chaque mot doit se retrouver dans le bien, le client (nom, téléphone), le vendeur, le numéro
// de clé ou la facture. `orderBy` : createdAt, total, status, keyNumber, invoiceNumber, property, client
// ou seller. `categoryId` : la catégorie du bien ; `propertyTypeId` : son type (`property_types`). `status` : ongoing, terminated, investigation, missing ou deceased ; `commercialMode` : rental ou sale.
export async function GET(request: NextRequest) {
  try {
    const page = await TransactionsServicesImpl.collections(
      readSearchParams<ListTransactionsDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/transactions  { ids: [...] }
// Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Un id inconnu ou déjà supprimé est
// en `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await TransactionsServicesImpl.deleteMany(
      await readJsonBody<DeleteManyTransactionsDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
