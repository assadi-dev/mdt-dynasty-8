import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdatePropertyTypeDto } from "@/features/property-types/dto/schema"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"

// GET /api/v1/property-type/[id]
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property-type/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await PropertyTypesServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/property-type/[id]  { name?, position?, isVisible? }
// Modification partielle : l'id est dans l'URL, le corps ne porte que les champs modifiés.
// 409 si un autre type porte déjà le nouveau nom.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/property-type/[id]">
) {
  try {
    const { id } = await ctx.params
    const propertyType = await PropertyTypesServicesImpl.update(
      id,
      await readJsonBody<UpdatePropertyTypeDto>(request)
    )
    return NextResponse.json(propertyType)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/property-type/[id]  → 204, sans corps. 404 si le type n'existe pas (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property-type/[id]">
) {
  try {
    const { id } = await ctx.params
    await PropertyTypesServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
