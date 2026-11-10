import { and, eq, inArray, isNull, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { transactionTypes } from "@/db/schemas"

import type { ITransactionTypesWriteRepository } from "../entities/repository"

const notDeleted = isNull(transactionTypes.deletedAt)

// Suppression douce des types qui correspondent à `condition`, ceux déjà supprimés exclus.
// Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(transactionTypes)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: transactionTypes.id })
  return rows.map((row) => row.id)
}

export const TransactionTypesWriteRepositoriesImpl: ITransactionTypesWriteRepository =
  {
    async create(data) {
      const [row] = await db.insert(transactionTypes).values(data).returning()
      return row
    },

    async createMany(data) {
      return db.insert(transactionTypes).values(data).returning()
    },

    async update(id, data) {
      const [row] = await db
        .update(transactionTypes)
        .set(data)
        .where(and(eq(transactionTypes.id, id), notDeleted))
        .returning()
      return row ?? null
    },

    async delete(id) {
      return (await softDelete(eq(transactionTypes.id, id))).length > 0
    },

    async deleteMany(ids) {
      return softDelete(inArray(transactionTypes.id, ids))
    },

    async updateManyZone(ids, zoneId) {
      const rows = await db
        .update(transactionTypes)
        .set({ zoneId })
        .where(and(inArray(transactionTypes.id, ids), notDeleted))
        .returning({ id: transactionTypes.id })
      return rows.map((row) => row.id)
    },
  }
