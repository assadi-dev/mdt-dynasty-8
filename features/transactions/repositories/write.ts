import { and, eq, inArray, isNull, ne, sql, type SQL } from "drizzle-orm"

import { db } from "@/db"
import {
  transactions,
  transactionStats,
  type TransactionsSqlInfer,
} from "@/db/schemas"

import type {
  ITransactionsWriteRepository,
  TrackingRow,
} from "../entities/repository"

const notDeleted = isNull(transactions.deletedAt)

type Executor = Parameters<Parameters<typeof db.transaction>[0]>[0]

// Écrit la ligne de suivi de chaque transaction donnée, d'après celle d'avant (créée si elle manque). Les copies
// de la transaction suivent sa correction (client, bien, type, prix) avec la période et le cumul ; le vendeur et le
// début ne changent jamais.
async function trackAll(
  tx: Executor,
  rows: TransactionsSqlInfer[],
  track: TrackingRow
) {
  if (rows.length === 0) return
  const previous = new Map(
    (
      await tx
        .select()
        .from(transactionStats)
        .where(
          inArray(
            transactionStats.transactionId,
            rows.map((row) => row.id)
          )
        )
    ).map((stats) => [stats.transactionId, stats])
  )
  await tx
    .insert(transactionStats)
    .values(rows.map((row) => track(row, previous.get(row.id) ?? null)))
    .onConflictDoUpdate({
      target: transactionStats.transactionId,
      set: {
        basePrice: sql`excluded.base_price`,
        total: sql`excluded.total`,
        commercialMode: sql`excluded.commercial_mode`,
        transactionTypeId: sql`excluded.transaction_type_id`,
        clientId: sql`excluded.client_id`,
        propertyId: sql`excluded.property_id`,
        endedAt: sql`excluded.ended_at`,
        elapsedDays: sql`excluded.elapsed_days`,
        accumulatedTotal: sql`excluded.accumulated_total`,
        updatedAt: new Date(),
      },
    })
}

// Suppression douce des transactions qui correspondent à `condition`, celles déjà supprimées exclues, et retrait
// de leur ligne de suivi : une transaction supprimée est traitée comme si elle n'avait jamais existé dans les
// statistiques. Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  return db.transaction(async (tx) => {
    const rows = await tx
      .update(transactions)
      .set({ deletedAt: new Date() })
      .where(and(condition, notDeleted))
      .returning({ id: transactions.id })
    const ids = rows.map((row) => row.id)
    if (ids.length > 0) {
      await tx
        .delete(transactionStats)
        .where(inArray(transactionStats.transactionId, ids))
    }
    return ids
  })
}

export const TransactionsWriteRepositoriesImpl: ITransactionsWriteRepository = {
  async create(data, track) {
    return db.transaction(async (tx) => {
      const [row] = await tx.insert(transactions).values(data).returning()
      await trackAll(tx, [row], track)
      return row
    })
  },

  async update(id, data, track) {
    return db.transaction(async (tx) => {
      const [row] = await tx
        .update(transactions)
        .set(data)
        .where(and(eq(transactions.id, id), notDeleted))
        .returning()
      if (!row) return null
      if (track) await trackAll(tx, [row], track)
      return row
    })
  },

  async setStatusMany(ids, status, track) {
    return db.transaction(async (tx) => {
      const selected = and(inArray(transactions.id, ids), notDeleted)
      // Celles qui ont déjà ce statut ne sont pas réécrites : ni `updatedAt` ni suivi à toucher.
      const changed = await tx
        .update(transactions)
        .set({ status })
        .where(and(selected, ne(transactions.status, status)))
        .returning()
      await trackAll(tx, changed, track)
      const found = await tx
        .select({ id: transactions.id })
        .from(transactions)
        .where(selected)
      return found.map((row) => row.id)
    })
  },

  async delete(id) {
    return (await softDelete(eq(transactions.id, id))).length > 0
  },

  async deleteMany(ids) {
    return softDelete(inArray(transactions.id, ids))
  },
}
