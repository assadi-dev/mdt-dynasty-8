import { and, eq, gt, isNotNull, isNull, lt, sql } from "drizzle-orm"

import { db } from "@/db"
import { properties, propertyPhotos } from "@/db/schemas"

import type { IPropertyPhotosWriteRepository } from "../entities/repository"

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

// La couverture du bien : `undefined` ne touche à rien, `null` la retire, un id la pose. Seule cette
// feature écrit `properties.cover_media_id`.
async function writeCover(
  tx: Tx,
  propertyId: string,
  coverMediaId: string | null | undefined
) {
  if (coverMediaId === undefined) return
  await tx
    .update(properties)
    .set({ coverMediaId })
    .where(and(eq(properties.id, propertyId), isNull(properties.deletedAt)))
}

export const PropertyPhotosWriteRepositoriesImpl: IPropertyPhotosWriteRepository =
  {
    async attach({ propertyId, mediaIds, firstPosition, coverMediaId }) {
      await db.transaction(async (tx) => {
        await tx.insert(propertyPhotos).values(
          mediaIds.map((mediaId, index) => ({
            propertyId,
            mediaId,
            position: firstPosition + index,
          }))
        )
        await writeCover(tx, propertyId, coverMediaId)
      })
    },

    async remove({ propertyId, mediaId, coverMediaId }) {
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
        // Les photos suivantes remontent d'un rang : les rangs restent 1..n.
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
        await writeCover(tx, propertyId, coverMediaId)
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

    async setCover(propertyId, mediaId) {
      await db.transaction((tx) => writeCover(tx, propertyId, mediaId))
    },

    async restore({ propertyId, photoId, position, coverMediaId }) {
      return db.transaction(async (tx) => {
        const [restored] = await tx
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
        if (!restored) return false
        await writeCover(tx, propertyId, coverMediaId)
        return true
      })
    },

    async purgeBefore(date) {
      const rows = await db
        .delete(propertyPhotos)
        .where(
          and(
            isNotNull(propertyPhotos.deletedAt),
            lt(propertyPhotos.deletedAt, date)
          )
        )
        .returning({ mediaId: propertyPhotos.mediaId })
      return rows.map((row) => row.mediaId)
    },
  }
