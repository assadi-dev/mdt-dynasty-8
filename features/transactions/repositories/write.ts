import { and, eq, inArray, isNull, sql, type SQL } from "drizzle-orm"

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

// Écrit la ligne de suivi de chaque transaction donnée, d'après celle d'avant (créée si elle manque). Seules les
// colonnes que le suivi fait bouger sont mises à jour : les copies de la transaction ne changent jamais.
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
        endedAt: sql`excluded.ended_at`,
        elapsedDays: sql`excluded.elapsed_days`,
        accumulatedTotal: sql`excluded.accumulated_total`,
        updatedAt: new Date(),
      },
    })
}

// Suppression douce des transactions qui correspondent à `condition`, celles déjà supprimées exclues, et fin
// de leur contrat dans le suivi. Renvoie les ids supprimés.
async function softDelete(condition: SQL, track: TrackingRow) {
  return db.transaction(async (tx) => {
    const rows = await tx
      .update(transactions)
      .set({ deletedAt: new Date() })
      .where(and(condition, notDeleted))
      .returning()
    await trackAll(tx, rows, track)
    return rows.map((row) => row.id)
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

  async delete(id, track) {
    return (await softDelete(eq(transactions.id, id), track)).length > 0
  },

  async deleteMany(ids, track) {
    return softDelete(inArray(transactions.id, ids), track)
  },
}
