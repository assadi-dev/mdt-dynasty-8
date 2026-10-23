import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyClientsDto,
  ListClientsDto,
} from "@/features/clients/dto/schema"
import { ClientsServicesImpl } from "@/features/clients/services"

// La collection se lit et se supprime au pluriel (`/clients`) ; un client se crée, se lit, se
// modifie et se supprime au singulier (`/client`).

// GET /api/v1/clients?page&pageSize&search&gender&isDead&orderBy&orderDirection
export async function GET(request: NextRequest) {
  try {
    const page = await ClientsServicesImpl.collections(
      readSearchParams<ListClientsDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/clients  { ids: [...] }
// Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Un id inconnu ou déjà
// supprimé est en `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await ClientsServicesImpl.deleteMany(
      await readJsonBody<DeleteManyClientsDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
