import { and, eq, inArray, isNull, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { transactions } from "@/db/schemas"

import type { ITransactionsWriteRepository } from "../entities/repository"

const notDeleted = isNull(transactions.deletedAt)

// Suppression douce des transactions qui correspondent à `condition`, celles déjà supprimées exclues.
// Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(transactions)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: transactions.id })
  return rows.map((row) => row.id)
}

export const TransactionsWriteRepositoriesImpl: ITransactionsWriteRepository = {
  async create(data) {
    const [row] = await db.insert(transactions).values(data).returning()
    return row
  },

  async update(id, data) {
    const [row] = await db
      .update(transactions)
      .set(data)
      .where(and(eq(transactions.id, id), notDeleted))
      .returning()
    return row ?? null
  },

  async delete(id) {
    return (await softDelete(eq(transactions.id, id))).length > 0
  },

  async deleteMany(ids) {
    return softDelete(inArray(transactions.id, ids))
  },
}
