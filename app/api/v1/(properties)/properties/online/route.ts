import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { SetOnlineManyPropertiesDto } from "@/features/properties/dto/schema"
import { PropertiesServicesImpl } from "@/features/properties/services"

// POST /api/v1/properties/online  { ids: [...], isOnline: boolean }
// Met les biens en ligne, visibles dans le catalogue (`isOnline: true`), ou les retire (`false`). Réponse
// 200 : { success: [ids mis à jour], fail: [{ id, reason }] }. Un id inconnu ou supprimé, ou un bien sans
// photo qu'on veut mettre en ligne, est en `fail` sans empêcher la mise à jour des autres.
export async function POST(request: NextRequest) {
  try {
    const result = await PropertiesServicesImpl.setOnlineMany(
      await readJsonBody<SetOnlineManyPropertiesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
