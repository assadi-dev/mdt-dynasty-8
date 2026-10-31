import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreateLinkDto } from "@/features/links/dto/schema"
import { LinksServicesImpl } from "@/features/links/services"

// POST /api/v1/link  { title, description?, url, isPublic? }
export async function POST(request: NextRequest) {
  try {
    const link = await LinksServicesImpl.create(
      await readJsonBody<CreateLinkDto>(request)
    )
    return NextResponse.json(link, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
