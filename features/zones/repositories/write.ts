import { and, eq, inArray, isNull, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { zones } from "@/db/schemas"

import type { IZonesWriteRepository } from "../entities/repository"

const notDeleted = isNull(zones.deletedAt)

// Suppression douce des zones qui correspondent à `condition`, celles déjà supprimées exclues.
// Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(zones)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: zones.id })
  return rows.map((row) => row.id)
}

export const ZonesWriteRepositoriesImpl: IZonesWriteRepository = {
  async create(data) {
    const [row] = await db.insert(zones).values(data).returning()
    return row
  },

  async createMany(data) {
    return db.insert(zones).values(data).returning()
  },

  async update(id, data) {
    const [row] = await db
      .update(zones)
      .set(data)
      .where(and(eq(zones.id, id), notDeleted))
      .returning()
    return row ?? null
  },

  async delete(id) {
    return (await softDelete(eq(zones.id, id))).length > 0
  },

  async deleteMany(ids) {
    return softDelete(inArray(zones.id, ids))
  },
}
