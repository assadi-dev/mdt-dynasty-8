import { after, NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { TransactionStatsServicesImpl } from "@/features/transaction-stats/services"

// POST /api/v1/transaction-stats/populate
// Sans corps. Réservée au rôle système (`transaction-stats:populate`). Crée en arrière-plan la ligne de suivi
// des transactions qui n'en ont pas encore (supprimées comprises) : la réponse part tout de suite, le travail
// tourne après elle (`after`) et son résultat est écrit dans les journaux du serveur.
// Réponse 202 : { status: "accepted", acceptedAt }. Relancer est sans danger : le peuplement est idempotent.
export async function POST() {
  try {
    const accepted =
      await TransactionStatsServicesImpl.populateInBackground(after)
    return NextResponse.json(accepted, { status: 202 })
  } catch (error) {
    return handleApiError(error)
  }
}
