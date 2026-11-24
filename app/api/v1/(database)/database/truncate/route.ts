import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { ClearDatabaseDto } from "@/features/database/dto/schema"
import { DatabaseServicesImpl } from "@/features/database/services"

// POST /api/v1/database/truncate  { confirm }
// **Vide la base de données, sans retour possible** : toutes les données, sauf les comptes des employés système (compte, fiche, photo) et les
// réglages de l'agence (rôles et permissions, marges, taxes, secteurs, types et catégories de biens). Le journal d'audit est vidé aussi : sa
// première ligne dit ce vidage. `confirm` est le nom de la base connectée ; un autre nom est refusé (400) et la réponse dit quelle base est
// connectée. Réservée à `database:truncate` (sur option : le rôle système l'a ; tout autre rôle perd son propre compte avec les autres).
// Réponses : 200 `{ database, truncated, kept, removed }` ; 400 confirmation incorrecte ; 403 permission manquante ; 409 aucun compte système.
export async function POST(request: NextRequest) {
  try {
    return NextResponse.json(
      await DatabaseServicesImpl.clear(
        await readJsonBody<ClearDatabaseDto>(request)
      )
    )
  } catch (error) {
    return handleApiError(error)
  }
}
