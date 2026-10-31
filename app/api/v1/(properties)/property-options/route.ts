import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { PropertiesServicesImpl } from "@/features/properties/services"

// GET /api/v1/property-options
// La liste de choix des biens du formulaire d'une location / vente (`property:read`) : les biens **en ligne**,
// groupés par type de propriété (« Appartement », « Garage »…) dans l'ordre d'affichage des types, les biens de
// chaque type dans l'ordre de leur création. Pas de pagination ni de paramètre : `[{ type: { id, name },
// properties: [{ id, name, commercialMode, rentalPrice, salePrice, isAvailable, coverUrl }] }]`.
export async function GET() {
  try {
    return NextResponse.json(await PropertiesServicesImpl.options())
  } catch (error) {
    return handleApiError(error)
  }
}
