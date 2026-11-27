import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateTransactionDto } from "@/features/transactions/dto/schema"
import { TransactionsServicesImpl } from "@/features/transactions/services"

// GET /api/v1/transaction/[id]
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/transaction/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await TransactionsServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/v1/transaction/[id]  { status?, keyCount?, keyNumber?, invoiceNumber?, clientId?, propertyId?,
//   transactionTypeId?, basePrice?, taxIds?, keptTaxes? }
// Modification partielle : l'id est dans l'URL, le corps ne porte que les champs modifiés. `invoiceNumber:
// null` efface la facture. `keptTaxes` : les taxes figées à garder ; `taxIds` : celles qu'on ajoute. La marge et le
// total ne se saisissent pas (recalculés par le serveur) ; le vendeur et la date ne changent pas.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/transaction/[id]">
) {
  try {
    const { id } = await ctx.params
    const transaction = await TransactionsServicesImpl.update(
      id,
      await readJsonBody<UpdateTransactionDto>(request)
    )
    return NextResponse.json(transaction)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/transaction/[id]  → 204, sans corps. 404 si la transaction n'existe pas (ou plus).
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/transaction/[id]">
) {
  try {
    const { id } = await ctx.params
    await TransactionsServicesImpl.delete(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
