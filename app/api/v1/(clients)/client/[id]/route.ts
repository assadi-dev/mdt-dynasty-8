import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateClientDto } from "@/features/clients/dto/schema"
import { ClientsServicesImpl } from "@/features/clients/services"

// GET /api/v1/client/[id]
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/client/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await ClientsServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/client/[id]  { firstName?, lastName?, gender?, phone?, isDead? }
// Modification partielle : l'id est dans l'URL, le corps ne porte que les champs modifiés.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/client/[id]">
) {
  try {
    const { id } = await ctx.params
    const client = await ClientsServicesImpl.update(
      id,
      await readJsonBody<UpdateClientDto>(request)
    )
    return NextResponse.json(client)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/client/[id]  → 204, sans corps. 404 si le client n'existe pas (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/client/[id]">
) {
  try {
    const { id } = await ctx.params
    await ClientsServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
