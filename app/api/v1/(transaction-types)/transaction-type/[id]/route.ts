import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateTransactionTypeDto } from "@/features/transaction-types/dto/schema"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"

// GET /api/v1/transaction-type/[id]
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/transaction-type/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await TransactionTypesServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/transaction-type/[id]  { name?, value?, operator?, commercialMode? }
// Modification partielle : l'id est dans l'URL, le corps ne porte que les champs modifiés.
// 409 si un autre type porte déjà le nouveau nom.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/transaction-type/[id]">
) {
  try {
    const { id } = await ctx.params
    const transactionType = await TransactionTypesServicesImpl.update(
      id,
      await readJsonBody<UpdateTransactionTypeDto>(request)
    )
    return NextResponse.json(transactionType)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/transaction-type/[id]  → 204, sans corps. 404 si le type n'existe pas (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/transaction-type/[id]">
) {
  try {
    const { id } = await ctx.params
    await TransactionTypesServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
