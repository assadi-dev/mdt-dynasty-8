import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateSaleLocationDto } from "@/features/sale-locations/dto/schema"
import { SaleLocationsServicesImpl } from "@/features/sale-locations/services"

// GET /api/v1/sale-location/[id]
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/sale-location/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await SaleLocationsServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/sale-location/[id]  { status?, keyCount?, keyNumber?, invoiceNumber? }
// Modification partielle : l'id est dans l'URL, le corps ne porte que les champs modifiés. `invoiceNumber:
// null` efface la facture. Le client, le bien, le type, le prix, la marge et les taxes sont figés à la création.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/sale-location/[id]">
) {
  try {
    const { id } = await ctx.params
    const saleLocation = await SaleLocationsServicesImpl.update(
      id,
      await readJsonBody<UpdateSaleLocationDto>(request)
    )
    return NextResponse.json(saleLocation)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/sale-location/[id]  → 204, sans corps. 404 si la transaction n'existe pas (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/sale-location/[id]">
) {
  try {
    const { id } = await ctx.params
    await SaleLocationsServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
