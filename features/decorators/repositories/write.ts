import { and, eq, inArray, isNull, sql, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { decoratorWorks, decorators } from "@/db/schemas"

import type { IDecoratorsWriteRepository } from "../entities/repository"

const notDeleted = isNull(decorators.deletedAt)

// Suppression douce des décorateurs qui correspondent à `condition`, ceux déjà supprimés exclus. Renvoie les
// ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(decorators)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: decorators.id })
  return rows.map((row) => row.id)
}

export const DecoratorsWriteRepositoriesImpl: IDecoratorsWriteRepository = {
  async create(data) {
    const [row] = await db.insert(decorators).values(data).returning()
    return row
  },

  async update(id, data) {
    const [row] = await db
      .update(decorators)
      .set(data)
      .where(and(eq(decorators.id, id), notDeleted))
      .returning()
    return row ?? null
  },

  async setPhoto(id, photoId) {
    const rows = await db
      .update(decorators)
      .set({ photoId })
      .where(and(eq(decorators.id, id), notDeleted))
      .returning({ id: decorators.id })
    return rows.length > 0
  },

  async setWorks(decoratorId, mediaIds) {
    if (mediaIds.length === 0) return
    // Une seule requête : un média déjà rattaché à ce décorateur change de rang (`media_id` unique), un
    // nouveau est inséré. `setWhere` : une ligne d'un autre décorateur n'est pas touchée.
    await db
      .insert(decoratorWorks)
      .values(
        mediaIds.map((mediaId, index) => ({
          decoratorId,
          mediaId,
          position: index + 1,
        }))
      )
      .onConflictDoUpdate({
        target: decoratorWorks.mediaId,
        set: { position: sql`excluded.position`, updatedAt: new Date() },
        setWhere: eq(decoratorWorks.decoratorId, decoratorId),
      })
  },

  async deleteWorks(mediaIds) {
    if (mediaIds.length === 0) return
    await db
      .delete(decoratorWorks)
      .where(inArray(decoratorWorks.mediaId, mediaIds))
  },

  async delete(id) {
    return (await softDelete(eq(decorators.id, id))).length > 0
  },

  async deleteMany(ids) {
    return softDelete(inArray(decorators.id, ids))
  },
}
