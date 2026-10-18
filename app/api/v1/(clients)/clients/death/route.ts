import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { DeclareDeathManyClientsDto } from "@/features/clients/dto/schema"
import { ClientsServicesImpl } from "@/features/clients/services"

// POST /api/v1/clients/death  { ids: [...], isDead: boolean }
// Déclare le décès des clients (`isDead: true`) ou le retire (`false`). Réponse 200 :
// { success: [ids mis à jour], fail: [{ id, reason }] }. Un id inconnu ou supprimé est en `fail`
// sans empêcher la mise à jour des autres.
export async function POST(request: NextRequest) {
  try {
    const result = await ClientsServicesImpl.declareDeathMany(
      await readJsonBody<DeclareDeathManyClientsDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
