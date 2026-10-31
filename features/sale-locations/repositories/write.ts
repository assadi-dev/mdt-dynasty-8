import { and, eq, inArray, isNull, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { saleLocations } from "@/db/schemas"

import type { ISaleLocationsWriteRepository } from "../entities/repository"

const notDeleted = isNull(saleLocations.deletedAt)

// Suppression douce des transactions qui correspondent à `condition`, celles déjà supprimées exclues.
// Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(saleLocations)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: saleLocations.id })
  return rows.map((row) => row.id)
}

export const SaleLocationsWriteRepositoriesImpl: ISaleLocationsWriteRepository =
  {
    async create(data) {
      const [row] = await db.insert(saleLocations).values(data).returning()
      return row
    },

    async update(id, data) {
      const [row] = await db
        .update(saleLocations)
        .set(data)
        .where(and(eq(saleLocations.id, id), notDeleted))
        .returning()
      return row ?? null
    },

    async delete(id) {
      return (await softDelete(eq(saleLocations.id, id))).length > 0
    },

    async deleteMany(ids) {
      return softDelete(inArray(saleLocations.id, ids))
    },
  }
