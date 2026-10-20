import { and, eq, gt, isNotNull, isNull, notInArray, sql } from "drizzle-orm"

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

    async replace({ propertyId, mediaIds }) {
      await db.transaction(async (tx) => {
        const active = and(
          eq(propertyPhotos.propertyId, propertyId),
          isNull(propertyPhotos.deletedAt)
        )
        // Ce qui ne figure plus dans la liste est retiré (suppression douce).
        await tx
          .update(propertyPhotos)
          .set({ deletedAt: new Date() })
          .where(and(active, notInArray(propertyPhotos.mediaId, mediaIds)))

        const kept = new Set(
          (
            await tx
              .select({ mediaId: propertyPhotos.mediaId })
              .from(propertyPhotos)
              .where(active)
          ).map((row) => row.mediaId)
        )
        // Les rangs 1..n suivent la liste : une photo gardée change de rang, une nouvelle est ajoutée.
        for (const [index, mediaId] of mediaIds.entries()) {
          if (kept.has(mediaId)) {
            await tx
              .update(propertyPhotos)
              .set({ position: index + 1 })
              .where(and(active, eq(propertyPhotos.mediaId, mediaId)))
          } else {
            await tx
              .insert(propertyPhotos)
              .values({ propertyId, mediaId, position: index + 1 })
          }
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
