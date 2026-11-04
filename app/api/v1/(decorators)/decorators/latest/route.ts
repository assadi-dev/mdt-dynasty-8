import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { DecoratorsServicesImpl } from "@/features/decorators/services"

// GET /api/v1/decorators/latest
// **Publique** (aucune session, aucune permission) et dédiée au catalogue : les 8 derniers décorateurs inscrits, du plus
// récent au plus ancien, réduits à `{ id, firstName, lastName, decorationType, photoUrl }` — sans téléphone ni email. Réponse
// 200 : une liste, pas une page. La section « Les signatures » de l'accueil la lit.
export async function GET() {
  try {
    return NextResponse.json(await DecoratorsServicesImpl.latest())
  } catch (error) {
    return handleApiError(error)
  }
}
