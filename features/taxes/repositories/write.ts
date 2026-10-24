import { and, eq, inArray, isNull, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { taxes } from "@/db/schemas"

import type { ITaxesWriteRepository } from "../entities/repository"

const notDeleted = isNull(taxes.deletedAt)

// Suppression douce des taxes qui correspondent à `condition`, celles déjà supprimées exclues.
// Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(taxes)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: taxes.id })
  return rows.map((row) => row.id)
}

export const TaxesWriteRepositoriesImpl: ITaxesWriteRepository = {
  async create(data) {
    const [row] = await db.insert(taxes).values(data).returning()
    return row
  },

  async update(id, data) {
    const [row] = await db
      .update(taxes)
      .set(data)
      .where(and(eq(taxes.id, id), notDeleted))
      .returning()
    return row ?? null
  },

  async delete(id) {
    return (await softDelete(eq(taxes.id, id))).length > 0
  },

  async deleteMany(ids) {
    return softDelete(inArray(taxes.id, ids))
  },
}
