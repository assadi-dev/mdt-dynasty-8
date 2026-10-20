import { and, eq, inArray, isNull, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { medias } from "@/db/schemas"

import type { IMediasWriteRepository } from "../entities/repository"

const notDeleted = isNull(medias.deletedAt)

// Suppression douce des médias qui correspondent à `condition`, ceux déjà supprimés exclus.
// Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(medias)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: medias.id })
  return rows.map((row) => row.id)
}

export const MediasWriteRepositoriesImpl: IMediasWriteRepository = {
  async create(data) {
    // L'unicité de `key` se joue dans l'insertion même (deux envois simultanés de la même clé ne passent
    // pas tous les deux) et compte aussi les médias supprimés en douce, que `notDeleted` ne verrait pas.
    const [row] = await db
      .insert(medias)
      .values(data)
      .onConflictDoNothing({ target: medias.key })
      .returning()
    return row ?? null
  },

  async delete(id) {
    return (await softDelete(eq(medias.id, id))).length > 0
  },

  async deleteMany(ids) {
    return softDelete(inArray(medias.id, ids))
  },
}
