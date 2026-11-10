import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateZoneDto } from "@/features/zones/dto/schema"
import { ZonesServicesImpl } from "@/features/zones/services"

// GET /api/v1/zone/[id]  Exige `zone:read`. 404 si la zone n'existe pas (ou plus).
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/zone/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await ZonesServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/zone/[id]  { name?, description? }
// Exige `zone:update`. Modification partielle : l'id est dans l'URL, le corps ne porte que les champs
// modifiés. `description: null` efface la description. 409 si une autre zone porte déjà le nouveau nom.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/zone/[id]">
) {
  try {
    const { id } = await ctx.params
    const zone = await ZonesServicesImpl.update(
      id,
      await readJsonBody<UpdateZoneDto>(request)
    )
    return NextResponse.json(zone)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/zone/[id]  → 204, sans corps. Exige `zone:delete`. 404 si la zone n'existe pas (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/zone/[id]">
) {
  try {
    const { id } = await ctx.params
    await ZonesServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
