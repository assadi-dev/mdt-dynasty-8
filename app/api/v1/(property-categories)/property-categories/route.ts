import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyPropertyCategoriesDto,
  ListPropertyCategoriesDto,
} from "@/features/property-categories/dto/schema"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"

// La collection se lit et se supprime au pluriel (`/property-categories`) ; une catégorie se
// crée, se lit, se modifie et se supprime au singulier (`/property-category`).

// GET /api/v1/property-categories?page&pageSize&search&orderBy&orderDirection
export async function GET(request: NextRequest) {
  try {
    const page = await PropertyCategoriesServicesImpl.collections(
      readSearchParams<ListPropertyCategoriesDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/property-categories  { ids: [...] }
// Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Un id inconnu ou déjà
// supprimé est en `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await PropertyCategoriesServicesImpl.deleteMany(
      await readJsonBody<DeleteManyPropertyCategoriesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
