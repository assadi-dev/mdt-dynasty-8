import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreateSaleLocationDto } from "@/features/sale-locations/dto/schema"
import { SaleLocationsServicesImpl } from "@/features/sale-locations/services"

// POST /api/v1/sale-location
//   { clientId, propertyId, transactionTypeId, keyCount, keyNumber, taxIds?, basePrice?, status?, invoiceNumber? }
// Le vendeur est l'employé connecté. `basePrice` : le prix négocié (entier, en dollars) ; absent, le loyer ou
// le prix de vente du bien selon le type. `taxIds` : les taxes cochées (aucune par défaut). La marge est
// celle du type, les taux sont ceux des taxes : tous figés dans la transaction. Le total est **recalculé** par
// le serveur, jamais lu du corps. 400 si le client, le bien, le type ou une taxe est introuvable, si le bien
// n'est pas disponible ou ne se commercialise pas ainsi (location seule avec un type de vente).
export async function POST(request: NextRequest) {
  try {
    const saleLocation = await SaleLocationsServicesImpl.create(
      await readJsonBody<CreateSaleLocationDto>(request)
    )
    return NextResponse.json(saleLocation, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
