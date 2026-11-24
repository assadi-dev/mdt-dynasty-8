import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { ImportTransactionDto } from "@/features/imports/dto/schema"
import { ImportsServicesImpl } from "@/features/imports/services"

// POST /api/v1/import/transaction
//   { client, property, seller, service, status, sellingPrice, unitPrice, taxes, keyQuantity, keyNumber, invoice,
//     createdAt, updatedAt, dryRun? }
// Reprise d'UNE location ou vente de la V1, en vocabulaire V1 (`features/imports/dto/schema.ts`). Réservée au rôle
// système (`import:run`). Le service retrouve le client, le bien, le vendeur et le type de transaction par leur identité,
// crée au besoin un client « entreprise » et la fiche archivée d'un vendeur supprimé de la V1, puis écrit la transaction
// avec ses dates, son prix et ses taxes, et inscrit son ajout dans le journal d'audit (auteur : le vendeur, date : celle de création).
// Réponses : 201 `{ status: "created", audit: "created", … }` ; 200 `{ status: "existing", audit, … }` (déjà reprise : elle n'est pas
// réécrite, sa ligne du journal est créée ou mise à jour) ou `{ status: "ready", … }` (`dryRun`, rien n'est écrit) ; 400 si un lien est
// introuvable ou ambigu.
export async function POST(request: NextRequest) {
  try {
    const result = await ImportsServicesImpl.transaction(
      await readJsonBody<ImportTransactionDto>(request)
    )
    return NextResponse.json(result, {
      status: result.status === "created" ? 201 : 200,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
