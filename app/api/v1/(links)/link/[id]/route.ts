import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateLinkDto } from "@/features/links/dto/schema"
import { LinksServicesImpl } from "@/features/links/services"

// GET /api/v1/link/[id]
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/link/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await LinksServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/link/[id]  { title?, description?, url?, isPublic? }
// Modification partielle : l'id est dans l'URL, le corps ne porte que les champs modifiés.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/link/[id]">
) {
  try {
    const { id } = await ctx.params
    const link = await LinksServicesImpl.update(
      id,
      await readJsonBody<UpdateLinkDto>(request)
    )
    return NextResponse.json(link)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/link/[id]  → 204, sans corps. 404 si le lien n'existe pas (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/link/[id]">
) {
  try {
    const { id } = await ctx.params
    await LinksServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
