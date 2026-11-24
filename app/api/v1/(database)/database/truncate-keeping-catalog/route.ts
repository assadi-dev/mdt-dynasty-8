import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { ClearDatabaseDto } from "@/features/database/dto/schema"
import { DatabaseServicesImpl } from "@/features/database/services"

// POST /api/v1/database/truncate-keeping-catalog  { confirm }
// **Vide la base de données en gardant le catalogue, sans retour possible** : comme `POST /api/v1/database/truncate` (mêmes droits, même
// confirmation, mêmes réponses), mais les biens avec leurs photos, la galerie de l'accueil et les biens d'exception restent, avec les
// catégories, les types de biens, les marges, les taxes et les secteurs. Part tout le reste : clients, locations et ventes, décorateurs,
// employés et comptes qui ne sont pas système, favoris, documents, autres médias, et le journal d'audit (sa première ligne dit ce vidage).
// Pour reprendre les clients, les employés et les locations et ventes sans refaire les biens. Réservée à `database:truncate`.
// Réponses : 200 `{ database, scope: "catalog", truncated, kept, removed }` ; 400 confirmation incorrecte (le message dit quelle base est
// connectée) ; 403 permission manquante ; 409 aucun compte système.
export async function POST(request: NextRequest) {
  try {
    return NextResponse.json(
      await DatabaseServicesImpl.clearKeepingCatalog(
        await readJsonBody<ClearDatabaseDto>(request)
      )
    )
  } catch (error) {
    return handleApiError(error)
  }
}
