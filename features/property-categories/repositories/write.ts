import { and, eq, inArray, isNull, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { propertyCategories } from "@/db/schemas"

import type { IPropertyCategoriesWriteRepository } from "../entities/repository"

const notDeleted = isNull(propertyCategories.deletedAt)

// Suppression douce des catégories qui correspondent à `condition`, celles déjà supprimées
// exclues. Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(propertyCategories)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: propertyCategories.id })
  return rows.map((row) => row.id)
}

export const PropertyCategoriesWriteRepositoriesImpl: IPropertyCategoriesWriteRepository =
  {
    async create(data) {
      const [row] = await db.insert(propertyCategories).values(data).returning()
      return row
    },

    async createMany(data) {
      return db.insert(propertyCategories).values(data).returning()
    },

    async update(id, data) {
      const [row] = await db
        .update(propertyCategories)
        .set(data)
        .where(and(eq(propertyCategories.id, id), notDeleted))
        .returning()
      return row ?? null
    },

    async delete(id) {
      return (await softDelete(eq(propertyCategories.id, id))).length > 0
    },

    async deleteMany(ids) {
      return softDelete(inArray(propertyCategories.id, ids))
    },

    async updateManyVisibility(ids, isVisible) {
      const rows = await db
        .update(propertyCategories)
        .set({ isVisible })
        .where(and(inArray(propertyCategories.id, ids), notDeleted))
        .returning({ id: propertyCategories.id })
      return rows.map((row) => row.id)
    },
  }
