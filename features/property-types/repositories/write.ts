import { and, eq, inArray, isNull, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { propertyTypes } from "@/db/schemas"

import type { IPropertyTypesWriteRepository } from "../entities/repository"

const notDeleted = isNull(propertyTypes.deletedAt)

// Suppression douce des types qui correspondent à `condition`, ceux déjà supprimés exclus.
// Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(propertyTypes)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: propertyTypes.id })
  return rows.map((row) => row.id)
}

export const PropertyTypesWriteRepositoriesImpl: IPropertyTypesWriteRepository =
  {
    async create(data) {
      const [row] = await db.insert(propertyTypes).values(data).returning()
      return row
    },

    async createMany(data) {
      return db.insert(propertyTypes).values(data).returning()
    },

    async update(id, data) {
      const [row] = await db
        .update(propertyTypes)
        .set(data)
        .where(and(eq(propertyTypes.id, id), notDeleted))
        .returning()
      return row ?? null
    },

    async delete(id) {
      return (await softDelete(eq(propertyTypes.id, id))).length > 0
    },

    async deleteMany(ids) {
      return softDelete(inArray(propertyTypes.id, ids))
    },

    async updateManyVisibility(ids, isVisible) {
      const rows = await db
        .update(propertyTypes)
        .set({ isVisible })
        .where(and(inArray(propertyTypes.id, ids), notDeleted))
        .returning({ id: propertyTypes.id })
      return rows.map((row) => row.id)
    },
  }
