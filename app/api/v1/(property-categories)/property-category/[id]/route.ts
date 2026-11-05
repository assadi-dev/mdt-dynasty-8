import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdatePropertyCategoryDto } from "@/features/property-categories/dto/schema"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"

// GET /api/v1/property-category/[id]
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property-category/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await PropertyCategoriesServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/property-category/[id]  { name?, isVisible? }
// Modification partielle : l'id est dans l'URL, le corps ne porte que les champs modifiés.
// 409 si une autre catégorie porte déjà le nouveau nom.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/property-category/[id]">
) {
  try {
    const { id } = await ctx.params
    const propertyCategory = await PropertyCategoriesServicesImpl.update(
      id,
      await readJsonBody<UpdatePropertyCategoryDto>(request)
    )
    return NextResponse.json(propertyCategory)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/property-category/[id]  → 204, sans corps. 404 si la catégorie n'existe pas
// (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property-category/[id]">
) {
  try {
    const { id } = await ctx.params
    await PropertyCategoriesServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
