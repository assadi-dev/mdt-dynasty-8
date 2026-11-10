import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyZonesDto,
  ListZonesDto,
} from "@/features/zones/dto/schema"
import { ZonesServicesImpl } from "@/features/zones/services"

// La collection se lit et se supprime au pluriel (`/zones`) ; une zone se crée, se lit, se modifie
// et se supprime au singulier (`/zone`).

// GET /api/v1/zones?page&pageSize&search&orderBy&orderDirection
// `search` : chaque mot doit se retrouver dans le nom ou la description. `orderBy` : name, createdAt ou
// updatedAt. Exige `zone:read`.
export async function GET(request: NextRequest) {
  try {
    const page = await ZonesServicesImpl.collections(
      readSearchParams<ListZonesDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/zones  { ids: [...] }
// Exige `zone:delete`. Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Un id inconnu ou
// déjà supprimé est en `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await ZonesServicesImpl.deleteMany(
      await readJsonBody<DeleteManyZonesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
