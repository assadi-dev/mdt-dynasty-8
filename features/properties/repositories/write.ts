import { and, eq, inArray, isNull, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { properties } from "@/db/schemas"

import type { IPropertiesWriteRepository } from "../entities/repository"

const notDeleted = isNull(properties.deletedAt)

// Suppression douce des biens qui correspondent à `condition`, ceux déjà supprimés exclus.
// Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(properties)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: properties.id })
  return rows.map((row) => row.id)
}

export const PropertiesWriteRepositoriesImpl: IPropertiesWriteRepository = {
  async create(data) {
    const [row] = await db.insert(properties).values(data).returning()
    return row
  },

  async update(id, data) {
    const [row] = await db
      .update(properties)
      .set(data)
      .where(and(eq(properties.id, id), notDeleted))
      .returning()
    return row ?? null
  },

  async delete(id) {
    return (await softDelete(eq(properties.id, id))).length > 0
  },

  async deleteMany(ids) {
    return softDelete(inArray(properties.id, ids))
  },

  async updateManyFlags(ids, flags) {
    if (ids.length === 0) return []
    const rows = await db
      .update(properties)
      .set(flags)
      .where(and(inArray(properties.id, ids), notDeleted))
      .returning({ id: properties.id })
    return rows.map((row) => row.id)
  },
}
