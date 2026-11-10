import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { SetZoneManyTransactionTypesDto } from "@/features/transaction-types/dto/schema"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"

// POST /api/v1/transaction-types/zone  { ids: [...], zoneId: string | null }
// Affecte plusieurs marges au même secteur (`zoneId`), ou les en détache (`zoneId: null`) :
// `transaction-type:update`, et `zone:read` pour désigner un secteur. Pour une seule marge : `PATCH /transaction-type/[id]`.
// Réponse 200 : { success: [ids modifiés], fail: [{ id, reason }] }. Un id inconnu ou supprimé est en `fail` sans
// empêcher l'affectation des autres ; un secteur inconnu (404) refuse toute la demande.
export async function POST(request: NextRequest) {
  try {
    const result = await TransactionTypesServicesImpl.setZoneMany(
      await readJsonBody<SetZoneManyTransactionTypesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
