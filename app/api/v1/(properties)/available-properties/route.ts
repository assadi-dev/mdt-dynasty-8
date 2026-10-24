import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListPropertiesDto } from "@/features/properties/dto/schema"
import { PropertiesServicesImpl } from "@/features/properties/services"

// GET /api/v1/available-properties?page&pageSize&search&typeId&categoryId&commercialMode&orderBy&orderDirection
// La liste de la page « Biens disponibles » (`available-properties:read`) : mêmes paramètres et même réponse que
// `GET /api/v1/properties`, mais **tous** les biens, quel que soit leur état de disponibilité ou `isOnline`.
// `isAvailable` reste un filtre facultatif ; `isOnline` est ignoré.
export async function GET(request: NextRequest) {
  try {
    const page = await PropertiesServicesImpl.availableCollections(
      readSearchParams<ListPropertiesDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}
