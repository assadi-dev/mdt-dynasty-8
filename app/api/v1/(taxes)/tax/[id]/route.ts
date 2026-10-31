import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateTaxDto } from "@/features/taxes/dto/schema"
import { TaxesServicesImpl } from "@/features/taxes/services"

// GET /api/v1/tax/[id]
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/tax/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await TaxesServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/tax/[id]  { name?, value?, description? }
// Modification partielle : l'id est dans l'URL, le corps ne porte que les champs modifiés.
// `description: null` efface la description. 409 si une autre taxe porte déjà le nouveau nom.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/tax/[id]">
) {
  try {
    const { id } = await ctx.params
    const tax = await TaxesServicesImpl.update(
      id,
      await readJsonBody<UpdateTaxDto>(request)
    )
    return NextResponse.json(tax)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/tax/[id]  → 204, sans corps. 404 si la taxe n'existe pas (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/tax/[id]">
) {
  try {
    const { id } = await ctx.params
    await TaxesServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
