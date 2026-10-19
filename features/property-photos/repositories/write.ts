import { and, eq, gt, isNotNull, isNull, sql } from "drizzle-orm"

import { db } from "@/db"
import { propertyPhotos } from "@/db/schemas"

import type { IPropertyPhotosWriteRepository } from "../entities/repository"

export const PropertyPhotosWriteRepositoriesImpl: IPropertyPhotosWriteRepository =
  {
    async attach({ propertyId, mediaIds, firstPosition }) {
      await db.insert(propertyPhotos).values(
        mediaIds.map((mediaId, index) => ({
          propertyId,
          mediaId,
          position: firstPosition + index,
        }))
      )
    },

    async remove(propertyId, mediaId) {
      return db.transaction(async (tx) => {
        const [removed] = await tx
          .update(propertyPhotos)
          .set({ deletedAt: new Date() })
          .where(
            and(
              eq(propertyPhotos.propertyId, propertyId),
              eq(propertyPhotos.mediaId, mediaId),
              isNull(propertyPhotos.deletedAt)
            )
          )
          .returning({ position: propertyPhotos.position })
        if (!removed) return false
        // Les photos suivantes remontent d'un rang : les rangs restent 1..n (et si c'était la première,
        // la suivante devient la couverture).
        await tx
          .update(propertyPhotos)
          .set({ position: sql`${propertyPhotos.position} - 1` })
          .where(
            and(
              eq(propertyPhotos.propertyId, propertyId),
              isNull(propertyPhotos.deletedAt),
              gt(propertyPhotos.position, removed.position)
            )
          )
        return true
      })
    },

    async reorder(propertyId, mediaIds) {
      await db.transaction(async (tx) => {
        for (const [index, mediaId] of mediaIds.entries()) {
          await tx
            .update(propertyPhotos)
            .set({ position: index + 1 })
            .where(
              and(
                eq(propertyPhotos.propertyId, propertyId),
                eq(propertyPhotos.mediaId, mediaId),
                isNull(propertyPhotos.deletedAt)
              )
            )
        }
      })
    },

    async restore({ propertyId, photoId, position }) {
      const [restored] = await db
        .update(propertyPhotos)
        .set({ deletedAt: null, position })
        .where(
          and(
            eq(propertyPhotos.id, photoId),
            eq(propertyPhotos.propertyId, propertyId),
            isNotNull(propertyPhotos.deletedAt)
          )
        )
        .returning({ id: propertyPhotos.id })
      return restored !== undefined
    },
  }
