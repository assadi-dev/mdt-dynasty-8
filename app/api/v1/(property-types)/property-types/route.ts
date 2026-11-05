import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyPropertyTypesDto,
  ListPropertyTypesDto,
} from "@/features/property-types/dto/schema"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"

// La collection se lit et se supprime au pluriel (`/property-types`) ; un type se crée, se
// lit, se modifie et se supprime au singulier (`/property-type`).

// GET /api/v1/property-types?page&pageSize&search&isVisible&orderBy&orderDirection
// Les types se trient par nom, par date de création ou de modification (`orderBy=name&orderDirection=asc`).
export async function GET(request: NextRequest) {
  try {
    const page = await PropertyTypesServicesImpl.collections(
      readSearchParams<ListPropertyTypesDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/property-types  { ids: [...] }
// Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Un id inconnu ou déjà
// supprimé est en `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await PropertyTypesServicesImpl.deleteMany(
      await readJsonBody<DeleteManyPropertyTypesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
