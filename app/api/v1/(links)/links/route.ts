import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListLinksDto } from "@/features/links/dto/schema"
import { LinksServicesImpl } from "@/features/links/services"

// La collection se lit au pluriel (`/links`) ; un lien se crée, se lit, se modifie et se supprime
// au singulier (`/link`). Pas de suppression multiple : la page n'a pas de sélection.

// GET /api/v1/links?page&pageSize&search&orderBy&orderDirection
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
