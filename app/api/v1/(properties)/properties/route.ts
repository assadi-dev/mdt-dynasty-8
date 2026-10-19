import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyPropertiesDto,
  ListPropertiesDto,
} from "@/features/properties/dto/schema"
import { PropertiesServicesImpl } from "@/features/properties/services"

// La collection se lit et se supprime au pluriel (`/properties`) ; un bien se crée, se lit, se
// modifie et se supprime au singulier (`/property`).

// GET /api/v1/properties?page&pageSize&search&typeId&categoryId&commercialMode&isOnline&isAvailable&orderBy&orderDirection
// `orderBy` : name | rentalPrice | salePrice | createdAt | updatedAt. Chaque bien porte ses photos.
export async function GET(request: NextRequest) {
  try {
    const page = await PropertiesServicesImpl.collections(
      readSearchParams<ListPropertiesDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/properties  { ids: [...] }
// Réponse 200 : { success: [ids supprimés], fail: [{ id, reason }] }. Un id inconnu ou déjà
// supprimé est en `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await PropertiesServicesImpl.deleteMany(
      await readJsonBody<DeleteManyPropertiesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
