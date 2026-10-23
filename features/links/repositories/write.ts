import { and, eq, inArray, isNull } from "drizzle-orm"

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
  async deleteMany(ids, employeeId) {
    const rows = await db
      .update(bookmarks)
      .set({ deletedAt: new Date() })
      .where(
        and(
          inArray(bookmarks.id, ids),
          // Jamais un lien public ni celui d'un autre : la garde est dans la requête.
          eq(bookmarks.isPublic, false),
          eq(bookmarks.employeeId, employeeId),
          notDeleted
        )
      )
      .returning({ id: bookmarks.id })
    return rows.map((row) => row.id)
  },
}
