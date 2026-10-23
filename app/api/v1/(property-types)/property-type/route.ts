import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreatePropertyTypeDto } from "@/features/property-types/dto/schema"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"

// POST /api/v1/property-type  { name, position?, isVisible? }
// Sans `position`, le type passe en dernier. 409 si un autre type porte déjà ce nom.
export async function POST(request: NextRequest) {
  try {
    const propertyType = await PropertyTypesServicesImpl.create(
      await readJsonBody<CreatePropertyTypeDto>(request)
    )
    return NextResponse.json(propertyType, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
