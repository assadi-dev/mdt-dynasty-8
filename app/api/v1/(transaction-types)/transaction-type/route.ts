import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreateTransactionTypeDto } from "@/features/transaction-types/dto/schema"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"

// POST /api/v1/transaction-type  { name, value, operator, commercialMode }
// `value` : pourcentage entier de 0 à 100 (20 pour 20 %) ; `operator` : "increase" ou "decrease" ;
// `commercialMode` : "rental" (location) ou "sale" (vente). 409 si un autre type porte déjà ce nom.
export async function POST(request: NextRequest) {
  try {
    const transactionType = await TransactionTypesServicesImpl.create(
      await readJsonBody<CreateTransactionTypeDto>(request)
    )
    return NextResponse.json(transactionType, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
