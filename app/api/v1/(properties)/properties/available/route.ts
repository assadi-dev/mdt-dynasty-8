import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { SetAvailableManyPropertiesDto } from "@/features/properties/dto/schema"
import { PropertiesServicesImpl } from "@/features/properties/services"

// POST /api/v1/properties/available  { ids: [...], isAvailable: boolean }
// Rend les biens disponibles (`isAvailable: true`) ou indisponibles (`false`). Réponse 200 :
// { success: [ids mis à jour], fail: [{ id, reason }] }. Un id inconnu ou supprimé est en `fail` sans
// empêcher la mise à jour des autres.
export async function POST(request: NextRequest) {
  try {
    const result = await PropertiesServicesImpl.setAvailableMany(
      await readJsonBody<SetAvailableManyPropertiesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
