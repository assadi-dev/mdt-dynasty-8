import { and, eq, inArray, isNull, or } from "drizzle-orm"

import { db } from "@/db"
import { bookmarks } from "@/db/schemas"

import type { ILinksWriteRepository } from "../entities/repository"

const notDeleted = isNull(bookmarks.deletedAt)

export const LinksWriteRepositoriesImpl: ILinksWriteRepository = {
  async create(data) {
    const [row] = await db.insert(bookmarks).values(data).returning()
    return row
  },

  async update(id, data) {
    const [row] = await db
      .update(bookmarks)
      .set(data)
      .where(and(eq(bookmarks.id, id), notDeleted))
      .returning()
    return row ?? null
  },

  async delete(id) {
    const rows = await db
      .update(bookmarks)
      .set({ deletedAt: new Date() })
      .where(and(eq(bookmarks.id, id), notDeleted))
      .returning({ id: bookmarks.id })
    return rows.length > 0
  },
  async deleteMany(ids, { employeeId, ownPublic, anyPublic }) {
    // Chaque ligne de la liste est une façon d'avoir le droit ; sans aucune, rien n'est écrit.
    const allowed = [
      employeeId !== null
        ? and(
            eq(bookmarks.isPublic, false),
            eq(bookmarks.employeeId, employeeId)
          )
        : undefined,
      employeeId !== null && ownPublic
        ? and(
            eq(bookmarks.isPublic, true),
            eq(bookmarks.employeeId, employeeId)
          )
        : undefined,
      anyPublic ? eq(bookmarks.isPublic, true) : undefined,
    ].filter((condition) => condition !== undefined)
    if (allowed.length === 0) return []

    const rows = await db
      .update(bookmarks)
      .set({ deletedAt: new Date() })
      .where(and(inArray(bookmarks.id, ids), or(...allowed), notDeleted))
      .returning({ id: bookmarks.id })
    return rows.map((row) => row.id)
  },
}
