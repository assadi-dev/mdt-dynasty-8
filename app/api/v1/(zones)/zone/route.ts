import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreateZoneDto } from "@/features/zones/dto/schema"
import { ZonesServicesImpl } from "@/features/zones/services"

// POST /api/v1/zone  { name, description? }
// Exige `zone:create`. `description` : facultative, texte ou null. 409 si une autre zone porte déjà ce nom.
export async function POST(request: NextRequest) {
  try {
    const zone = await ZonesServicesImpl.create(
      await readJsonBody<CreateZoneDto>(request)
    )
    return NextResponse.json(zone, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
