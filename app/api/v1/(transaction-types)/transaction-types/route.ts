import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyTransactionTypesDto,
  ListTransactionTypesDto,
} from "@/features/transaction-types/dto/schema"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"

// La collection se lit et se supprime au pluriel (`/transaction-types`) ; un type se crée, se
// lit, se modifie et se supprime au singulier (`/transaction-type`).

// GET /api/v1/transaction-types?page&pageSize&search&operator&commercialMode&orderBy&orderDirection
// Pas de `position` : l'ordre de la V1 est celui de création, `orderBy=createdAt&orderDirection=asc`.
export async function GET(request: NextRequest) {
  try {
    const page = await TransactionTypesServicesImpl.collections(
      readSearchParams<ListTransactionTypesDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/transaction-types  { ids: [...] }
// Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Un id inconnu ou déjà
// supprimé est en `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await TransactionTypesServicesImpl.deleteMany(
      await readJsonBody<DeleteManyTransactionTypesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
