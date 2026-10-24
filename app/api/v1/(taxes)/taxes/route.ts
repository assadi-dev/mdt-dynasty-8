import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyTaxesDto,
  ListTaxesDto,
} from "@/features/taxes/dto/schema"
import { TaxesServicesImpl } from "@/features/taxes/services"

// La collection se lit et se supprime au pluriel (`/taxes`) ; une taxe se crée, se lit, se modifie
// et se supprime au singulier (`/tax`).

// GET /api/v1/taxes?page&pageSize&search&orderBy&orderDirection
// `search` : chaque mot doit se retrouver dans le nom ou la description. `orderBy` : name, value,
// createdAt ou updatedAt.
export async function GET(request: NextRequest) {
  try {
    const page = await TaxesServicesImpl.collections(
      readSearchParams<ListTaxesDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/taxes  { ids: [...] }
// Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Un id inconnu ou déjà
// supprimé est en `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await TaxesServicesImpl.deleteMany(
      await readJsonBody<DeleteManyTaxesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
