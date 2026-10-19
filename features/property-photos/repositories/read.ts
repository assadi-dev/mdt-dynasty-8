import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  sql,
} from "drizzle-orm"

import { db } from "@/db"
import { medias, properties, propertyPhotos } from "@/db/schemas"

import type { IPropertyPhotosReadRepository } from "../entities/repository"

// Une photo active : retirée en douce, ou dont le média est supprimé, elle ne l'est plus.
const active = and(isNull(propertyPhotos.deletedAt), isNull(medias.deletedAt))

const columns = {
  propertyId: propertyPhotos.propertyId,
  mediaId: propertyPhotos.mediaId,
  name: medias.originalName,
  position: propertyPhotos.position,
  // La couverture du bien est un média ; `=` donne `null` sans couverture.
  isCover: sql<boolean>`coalesce(${properties.coverMediaId} = ${propertyPhotos.mediaId}, false)`,
}

export const PropertyPhotosReadRepositoriesImpl: IPropertyPhotosReadRepository =
  {
    async findProperty(propertyId) {
      const [row] = await db
        .select({
          id: properties.id,
          isOnline: properties.isOnline,
          coverMediaId: properties.coverMediaId,
        })
        .from(properties)
        .where(and(eq(properties.id, propertyId), isNull(properties.deletedAt)))
        .limit(1)
      return row ?? null
    },

    async findActive(propertyId) {
      return (
        db
          .select(columns)
          .from(propertyPhotos)
          .innerJoin(medias, eq(medias.id, propertyPhotos.mediaId))
          .innerJoin(properties, eq(properties.id, propertyPhotos.propertyId))
          .where(and(eq(propertyPhotos.propertyId, propertyId), active))
          // `id` départage les rangs égaux (doublons transitoires d'un réordonnancement).
          .orderBy(asc(propertyPhotos.position), asc(propertyPhotos.id))
      )
    },

    async findActiveMany(propertyIds) {
      if (propertyIds.length === 0) return []
      return db
        .select(columns)
        .from(propertyPhotos)
        .innerJoin(medias, eq(medias.id, propertyPhotos.mediaId))
        .innerJoin(properties, eq(properties.id, propertyPhotos.propertyId))
        .where(and(inArray(propertyPhotos.propertyId, propertyIds), active))
        .orderBy(
          asc(propertyPhotos.propertyId),
          asc(propertyPhotos.position),
          asc(propertyPhotos.id)
        )
    },

    async findRemoved(propertyId, mediaId) {
      const [row] = await db
        .select({
          id: propertyPhotos.id,
          mediaId: propertyPhotos.mediaId,
          deletedAt: propertyPhotos.deletedAt,
        })
        .from(propertyPhotos)
        .where(
          and(
            eq(propertyPhotos.propertyId, propertyId),
            eq(propertyPhotos.mediaId, mediaId),
            isNotNull(propertyPhotos.deletedAt)
          )
        )
        .orderBy(desc(propertyPhotos.deletedAt))
        .limit(1)
      // `isNotNull` garantit la date ; le type de la colonne la dit nullable.
      return row?.deletedAt
        ? { id: row.id, mediaId: row.mediaId, deletedAt: row.deletedAt }
        : null
    },

    async findExistingMediaIds(ids) {
      if (ids.length === 0) return []
      const rows = await db
        .select({ id: medias.id })
        .from(medias)
        .where(and(inArray(medias.id, ids), isNull(medias.deletedAt)))
      return rows.map((row) => row.id)
    },
  }
