import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListClientDocumentsDto } from "@/features/client-documents/dto/schema"
import { ClientDocumentsServicesImpl } from "@/features/client-documents/services"

// GET /api/v1/client/[id]/documents?page&pageSize&search&orderBy&orderDirection
// Les documents d'un client (la vue Documents de sa fiche), paginés : récents d'abord par défaut, `orderBy`
// `createdAt` ou `title`, `search` cherche dans le titre, la description et le nom du fichier. Réponse 200 :
// `Paginated<ClientDocument>`, dont `total` est le nombre de documents qui correspondent à la recherche. Un
// client inconnu ou sans document rend une page vide ; sa fiche se lit par `GET /api/v1/client/[id]`.
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/client/[id]/documents">
) {
  try {
    const { id } = await ctx.params
    const page = await ClientDocumentsServicesImpl.collections(
      id,
      readSearchParams<ListClientDocumentsDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}
