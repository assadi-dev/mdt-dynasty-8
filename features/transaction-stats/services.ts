import type {
  TransactionsSqlInfer,
  TransactionStatsSqlInfer,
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

// La base refuse une fin avant le début.
function notBeforeStart(endedAt: Date, transaction: TransactionsSqlInfer) {
  return endedAt < transaction.createdAt ? transaction.createdAt : endedAt
}

// La fin du contrat d'une transaction **déjà enregistrée** (cf. `decisions/statistiques-revenus.md`).
// Le passage à un autre statut que « En cours » n'est pas daté sur `transactions`. On prend donc ce qu'on
// connaît de mieux : la dernière modification d'une transaction qui n'est plus « En cours ». Une
// approximation, pour le passé seulement : les changements à venir poseront la vraie date
// (`trackedEndedAtFactory`).
function endedAtFactory(transaction: TransactionsSqlInfer): Date | null {
  if (transaction.status === "ongoing") return null
  return notBeforeStart(transaction.updatedAt, transaction)
}

// La fin du contrat au moment où `transaction` vient d'être écrite, `previous` étant sa ligne de suivi d'avant
// (vide si elle n'en avait pas) :
//  - « En cours » : le contrat court (un retour à « En cours » efface la fin) ;
//  - tout autre statut : le contrat prend fin maintenant, sauf s'il était déjà terminé (il garde sa date).
// Une transaction supprimée n'a pas de ligne : elle ne passe jamais ici.
function trackedEndedAtFactory(
  transaction: TransactionsSqlInfer,
  previous: TransactionStatsSqlInfer | null,
  now: Date
): Date | null {
  if (transaction.status === "ongoing") return null
  return notBeforeStart(previous?.endedAt ?? now, transaction)
}

// La ligne de suivi d'une transaction : les copies, la période, les jours entiers écoulés (jusqu'à la fin,
// ou jusqu'à `now` si le contrat court) et, pour une location seulement, le cumul. Le premier jour est dû :
// `total × (jours + 1)`.
function statsRowFactory(
  transaction: TransactionsSqlInfer,
  endedAt: Date | null,
  now: Date
): TransactionStatsSqlInsert {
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

// Une transaction supprimée est traitée comme si elle n'avait jamais existé : le service `transactions` retire sa
// ligne en même temps. Celles supprimées avant cette règle ont encore la leur : on la retire ici.
async function purgeDeleted() {
  return TransactionStatsWriteRepositoriesImpl.removeOfDeletedTransactions()
}

async function populate(now = new Date()) {
  const missing = await TransactionStatsReadRepositoriesImpl.findWithoutStats()
  let created = 0
  for (let start = 0; start < missing.length; start += BATCH_SIZE) {
    const rows = missing
      .slice(start, start + BATCH_SIZE)
      .map((transaction) =>
        statsRowFactory(transaction, endedAtFactory(transaction), now)
      )
    created += await TransactionStatsWriteRepositoriesImpl.insertMany(rows)
  }
  return created
}

export const TransactionStatsServicesImpl: TransactionStatsServices = {
  populate,

  purgeDeleted,

  trackingRow(transaction, previous, now = new Date()) {
    return statsRowFactory(
      transaction,
      trackedEndedAtFactory(transaction, previous, now),
      now
    )
  },

  async populateInBackground(schedule) {
    await AccountsServicesImpl.requirePermission("transaction-stats:populate")
    const acceptedAt = new Date()
    // Après la réponse, rien n'attend ce travail : une erreur n'a plus d'appelant à qui remonter, on
    // l'écrit dans les journaux. Le peuplement est idempotent, un nouveau lancement reprend où il s'est arrêté.
    schedule(async () => {
      try {
        const created = await populate()
        const removed = await purgeDeleted()
        console.info(
          `[transaction-stats] Peuplement terminé : ${created} ligne(s) créée(s), ${removed} retirée(s) (transactions supprimées).`
        )
      } catch (error) {
        console.error("[transaction-stats] Peuplement échoué :", error)
      }
    })
    return { status: "accepted", acceptedAt }
  },
}
