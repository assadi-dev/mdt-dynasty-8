import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreateDecoratorDto } from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"

// POST /api/v1/decorator
// { firstName, lastName, phone?, email?, experience?, averageCreationTime?, decorationType?, photoId? }
export async function POST(request: NextRequest) {
  try {
    const decorator = await DecoratorsServicesImpl.create(
      await readJsonBody<CreateDecoratorDto>(request)
    )
    return NextResponse.json(decorator, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
