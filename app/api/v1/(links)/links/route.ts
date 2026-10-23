import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyLinksDto,
  ListLinksDto,
} from "@/features/links/dto/schema"
import { LinksServicesImpl } from "@/features/links/services"

// La collection se lit au pluriel (`/links`) ; un lien se crée, se lit, se modifie et se supprime
// au singulier (`/link`).

// GET /api/v1/links?page&pageSize&search&isPublic&orderBy&orderDirection
// Les liens visibles par l'utilisateur connecté : les liens publics d'abord, puis les siens.
export async function GET(request: NextRequest) {
  try {
    const page = await LinksServicesImpl.collections(
      readSearchParams<ListLinksDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/links  { ids: [...] }
// Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Seuls les liens personnels de
// l'utilisateur sont supprimés : un lien de l'agence, un id inconnu ou invisible est en `fail`, sans
// empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await LinksServicesImpl.deleteMany(
      await readJsonBody<DeleteManyLinksDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
