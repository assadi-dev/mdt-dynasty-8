import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { SetStatusManyTransactionsDto } from "@/features/transactions/dto/schema"
import { TransactionsServicesImpl } from "@/features/transactions/services"

// POST /api/v1/transactions/status  { ids: [...], status }
// Donne le même statut (ongoing, terminated, investigation, missing ou deceased) à plusieurs locations ou ventes.
// Réponse 200 : { success: [ids au statut demandé], fail: [{ id, reason }] }. Un id inconnu ou supprimé est en
// `fail` sans empêcher la mise à jour des autres.
export async function POST(request: NextRequest) {
  try {
    const result = await TransactionsServicesImpl.setStatusMany(
      await readJsonBody<SetStatusManyTransactionsDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
