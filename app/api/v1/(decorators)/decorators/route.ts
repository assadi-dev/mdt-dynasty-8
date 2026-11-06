import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyDecoratorsDto,
  ListDecoratorsDto,
} from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"

// La collection se lit et se supprime au pluriel (`/decorators`) ; un décorateur se crée, se lit, se modifie
// et se supprime au singulier (`/decorator`).

// GET /api/v1/decorators?page&pageSize&search&orderBy&orderDirection
// **Publique**, lue par le back-office : la fiche entière, coordonnées comprises. La page publique `/decorators` lit
// `GET /api/v1/decorators/catalog`, sans coordonnées.
export async function GET(request: NextRequest) {
  try {
    const page = await DecoratorsServicesImpl.collections(
      readSearchParams<ListDecoratorsDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/decorators  { ids: [...] }
// Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Un id inconnu ou déjà supprimé est en
// `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await DecoratorsServicesImpl.deleteMany(
      await readJsonBody<DeleteManyDecoratorsDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
