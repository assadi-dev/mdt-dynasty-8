import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreatePropertyCategoryDto } from "@/features/property-categories/dto/schema"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"

// POST /api/v1/property-category  { name, isVisible? }
// 409 si une autre catégorie porte déjà ce nom.
export async function POST(request: NextRequest) {
  try {
    const propertyCategory = await PropertyCategoriesServicesImpl.create(
      await readJsonBody<CreatePropertyCategoryDto>(request)
    )
    return NextResponse.json(propertyCategory, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
