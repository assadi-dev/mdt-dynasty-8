import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdatePropertyDto } from "@/features/properties/dto/schema"
import { PropertiesServicesImpl } from "@/features/properties/services"

// GET /api/v1/property/[id]
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await PropertiesServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/property/[id]  { name?, typeId?, categoryId?, tagline?, description?, isFurnished?,
//   chestType?, chestCapacity?, address?, mapView?, commercialMode?, rentalPrice?, salePrice?,
//   isOnline?, isAvailable?, photos?: [{ id }] }
// Modification partielle : l'id est dans l'URL, le corps ne porte que les champs modifiés. Le bien est
// revérifié en entier (mode, prix, coffre). `photos`, s'il est envoyé, est la liste ENTIÈRE des photos voulues
// (ids de médias, dans l'ordre, la première est la couverture) : ce qui n'y figure plus est retiré, les
// nouveaux sont ajoutés ; absent, les photos ne bougent pas. Elles ont aussi leurs routes
// (`/property/[id]/photos`…). 409 si l'on met en ligne un bien sans photo.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/property/[id]">
) {
  try {
    const { id } = await ctx.params
    const property = await PropertiesServicesImpl.update(
      id,
      await readJsonBody<UpdatePropertyDto>(request)
    )
    return NextResponse.json(property)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/property/[id]  → 204, sans corps. 404 si le bien n'existe pas (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/property/[id]">
) {
  try {
    const { id } = await ctx.params
    await PropertiesServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
