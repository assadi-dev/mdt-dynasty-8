import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreateTaxDto } from "@/features/taxes/dto/schema"
import { TaxesServicesImpl } from "@/features/taxes/services"

// POST /api/v1/tax  { name, value, description? }
// `value` : taux entier de 0 à 100 (7 pour 7 %) ; `description` : facultative, texte ou null.
// 409 si une autre taxe porte déjà ce nom.
export async function POST(request: NextRequest) {
  try {
    const tax = await TaxesServicesImpl.create(
      await readJsonBody<CreateTaxDto>(request)
    )
    return NextResponse.json(tax, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
