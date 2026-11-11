import { and, asc, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm"

import { db } from "@/db"
import { medias, properties, propertyPhotos } from "@/db/schemas"
import { activePropertyPhoto } from "@/db/utils/property-photos"

import type { IPropertyPhotosReadRepository } from "../entities/repository"

// Une photo active : retirée en douce, ou dont le média est supprimé, elle ne l'est plus. La définition est partagée
// avec le catalogue public (`database/drizzle/utils/property-photos.ts`).
const active = activePropertyPhoto

const columns = {
  propertyId: propertyPhotos.propertyId,
  mediaId: propertyPhotos.mediaId,
  name: medias.originalName,
  key: medias.key,
  position: propertyPhotos.position,
}

export const PropertyPhotosReadRepositoriesImpl: IPropertyPhotosReadRepository =
  {
    async findProperty(propertyId) {
      const [row] = await db
        .select({
          id: properties.id,
          isOnline: properties.isOnline,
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
        .where(and(inArray(propertyPhotos.propertyId, propertyIds), active))
        .orderBy(
          asc(propertyPhotos.propertyId),
          asc(propertyPhotos.position),
          asc(propertyPhotos.id)
        )
    },

    async findCovers(propertyIds) {
      if (propertyIds.length === 0) return []
      return (
        db
          // Une ligne par bien : la première de chaque groupe, dans l'ordre d'affichage.
          .selectDistinctOn([propertyPhotos.propertyId], columns)
          .from(propertyPhotos)
          .innerJoin(medias, eq(medias.id, propertyPhotos.mediaId))
          .where(and(inArray(propertyPhotos.propertyId, propertyIds), active))
          .orderBy(
            asc(propertyPhotos.propertyId),
            asc(propertyPhotos.position),
            asc(propertyPhotos.id)
          )
      )
    },

    async isPublished(mediaId) {
      const [row] = await db
        .select({ id: propertyPhotos.id })
        .from(propertyPhotos)
        .innerJoin(medias, eq(medias.id, propertyPhotos.mediaId))
        .innerJoin(properties, eq(properties.id, propertyPhotos.propertyId))
        .where(
          and(
            eq(propertyPhotos.mediaId, mediaId),
            active,
            eq(properties.isOnline, true),
            isNull(properties.deletedAt)
          )
        )
        .limit(1)
      return row !== undefined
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
