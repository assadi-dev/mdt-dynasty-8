import { and, eq, inArray, isNull } from "drizzle-orm"

import { db } from "@/db"
import { medias } from "@/db/schemas"

import type { IMediasReadRepository } from "../entities/repository"

// Les médias supprimés (suppression douce) ne sont jamais renvoyés.
const notDeleted = isNull(medias.deletedAt)

export const MediasReadRepositoriesImpl: IMediasReadRepository = {
  async findById(id) {
    const [row] = await db
      .select()
      .from(medias)
      .where(and(eq(medias.id, id), notDeleted))
      .limit(1)
    return row ?? null
  },

  async findByKey(key) {
    const [row] = await db
      .select()
      .from(medias)
      .where(and(eq(medias.key, key), notDeleted))
      .limit(1)
    return row ?? null
  },

  async findByIds(ids) {
    return db
      .select()
      .from(medias)
      .where(and(inArray(medias.id, ids), notDeleted))
  },

  async findByKeys(keys) {
    return db
      .select()
      .from(medias)
      .where(and(inArray(medias.key, keys), notDeleted))
  },
}
