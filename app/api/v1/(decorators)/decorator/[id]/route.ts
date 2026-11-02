import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateDecoratorDto } from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"

// GET /api/v1/decorator/[id]
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/decorator/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await DecoratorsServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/decorator/[id]
// { firstName?, lastName?, phone?, email?, experience?, averageCreationTime?, decorationType? }
// Modification partielle : l'id est dans l'URL, le corps ne porte que les champs modifiés. La photo a sa
// propre route (`/decorator/[id]/photo`).
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/decorator/[id]">
) {
  try {
    const { id } = await ctx.params
    const decorator = await DecoratorsServicesImpl.update(
      id,
      await readJsonBody<UpdateDecoratorDto>(request)
    )
    return NextResponse.json(decorator)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/decorator/[id]  → 204, sans corps. 404 si le décorateur n'existe pas (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/decorator/[id]">
) {
  try {
    const { id } = await ctx.params
    await DecoratorsServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
