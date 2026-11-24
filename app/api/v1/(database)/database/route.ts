import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { DatabaseServicesImpl } from "@/features/database/services"

// GET /api/v1/database
// La base connectée et le sort des comptes dans un vidage : `{ name, systemAccounts, otherAccounts }`. Réservée à `database:read` (sur
// option : le rôle système l'a). Le nom rendu est celui qu'il faut renvoyer pour confirmer `POST /api/v1/database/truncate`.
export async function GET() {
  try {
    return NextResponse.json(await DatabaseServicesImpl.describe())
  } catch (error) {
    return handleApiError(error)
  }
}
