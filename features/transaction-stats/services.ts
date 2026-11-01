import type {
  TransactionsSqlInfer,
  TransactionStatsSqlInsert,
} from "@/db/schemas"

import { AccountsServicesImpl } from "@/features/accounts/services"

import type { TransactionStatsServices } from "./entities/services"
import { TransactionStatsReadRepositoriesImpl } from "./repositories/read"
import { TransactionStatsWriteRepositoriesImpl } from "./repositories/write"

const MS_PER_DAY = 24 * 60 * 60 * 1000

// Une requête d'insertion porte au plus 14 paramètres par ligne : 500 lignes restent très en dessous
// de la limite de Postgres (65 535).
const BATCH_SIZE = 500

// La fin du contrat d'une transaction **déjà enregistrée** (cf. `decisions/statistiques-revenus.md`).
// Seule la suppression est datée sur `transactions` ; le passage à un autre statut que « En cours » ne
// l'est pas. On prend donc ce qu'on connaît de mieux : la suppression, sinon la dernière modification
// d'une transaction qui n'est plus « En cours ». Une approximation, pour le passé seulement : les
// changements à venir poseront la vraie date.
function endedAtFactory(transaction: TransactionsSqlInfer): Date | null {
  const endedAt =
    transaction.deletedAt ??
    (transaction.status === "ongoing" ? null : transaction.updatedAt)
  if (!endedAt) return null
  // La base refuse une fin avant le début.
  return endedAt < transaction.createdAt ? transaction.createdAt : endedAt
}

// La ligne de suivi d'une transaction : les copies, la période, les jours entiers écoulés (jusqu'à la fin,
// ou jusqu'à `now` si le contrat court) et, pour une location seulement, le cumul. Le premier jour est dû :
// `total × (jours + 1)`.
function statsRowFactory(
  transaction: TransactionsSqlInfer,
  now: Date
): TransactionStatsSqlInsert {
  const endedAt = endedAtFactory(transaction)
  const until = endedAt ?? now
  const elapsedDays = Math.max(
    0,
    Math.floor((until.getTime() - transaction.createdAt.getTime()) / MS_PER_DAY)
  )
  return {
    transactionId: transaction.id,
    basePrice: transaction.basePrice,
    total: transaction.total,
    commercialMode: transaction.commercialMode,
    transactionTypeId: transaction.transactionTypeId,
    sellerId: transaction.sellerId,
    clientId: transaction.clientId,
    propertyId: transaction.propertyId,
    startedAt: transaction.createdAt,
    endedAt,
    elapsedDays,
    accumulatedTotal:
      transaction.commercialMode === "rental"
        ? transaction.total * (elapsedDays + 1)
        : null,
  }
}

async function populate(now = new Date()) {
  const missing = await TransactionStatsReadRepositoriesImpl.findWithoutStats()
  let created = 0
  for (let start = 0; start < missing.length; start += BATCH_SIZE) {
    const rows = missing
      .slice(start, start + BATCH_SIZE)
      .map((transaction) => statsRowFactory(transaction, now))
    created += await TransactionStatsWriteRepositoriesImpl.insertMany(rows)
  }
  return created
}

export const TransactionStatsServicesImpl: TransactionStatsServices = {
  populate,

  async populateInBackground(schedule) {
    await AccountsServicesImpl.requirePermission("transaction-stats:populate")
    const acceptedAt = new Date()
    // Après la réponse, rien n'attend ce travail : une erreur n'a plus d'appelant à qui remonter, on
    // l'écrit dans les journaux. Le peuplement est idempotent, un nouveau lancement reprend où il s'est arrêté.
    schedule(async () => {
      try {
        const created = await populate()
        console.info(
          `[transaction-stats] Peuplement terminé : ${created} ligne(s) créée(s).`
        )
      } catch (error) {
        console.error("[transaction-stats] Peuplement échoué :", error)
      }
    })
    return { status: "accepted", acceptedAt }
  },
}
