import { and, eq, gt, isNotNull, isNull, lt, sql } from "drizzle-orm"

import { db } from "@/db"
import { propertyPhotos } from "@/db/schemas"

import type { IPropertyPhotosWriteRepository } from "../entities/repository"

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

// Le bien n'a plus de couverture. Toujours avant d'en poser une : une seule par bien (index unique), y
// compris sur une photo dont le média a été supprimé et que les lectures ne montrent plus.
async function clearCover(tx: Tx, propertyId: string) {
  await tx
    .update(propertyPhotos)
    .set({ isCover: false })
    .where(
      and(
        eq(propertyPhotos.propertyId, propertyId),
        eq(propertyPhotos.isCover, true)
      )
    )
}

// La couverture du bien : `undefined` ne touche à rien, `null` la retire, un id la pose (l'ancienne la
// perd).
async function writeCover(
  tx: Tx,
  propertyId: string,
  cover: string | null | undefined
) {
  if (cover === undefined) return
  await clearCover(tx, propertyId)
  if (cover === null) return
  await tx
    .update(propertyPhotos)
    .set({ isCover: true })
    .where(
      and(
        eq(propertyPhotos.propertyId, propertyId),
        eq(propertyPhotos.mediaId, cover),
        isNull(propertyPhotos.deletedAt)
      )
    )
}

export const PropertyPhotosWriteRepositoriesImpl: IPropertyPhotosWriteRepository =
  {
    async attach({ propertyId, mediaIds, firstPosition, cover }) {
      await db.transaction(async (tx) => {
        await tx.insert(propertyPhotos).values(
          mediaIds.map((mediaId, index) => ({
            propertyId,
            mediaId,
            position: firstPosition + index,
          }))
        )
        await writeCover(tx, propertyId, cover)
      })
    },

    async remove({ propertyId, mediaId, cover }) {
      return db.transaction(async (tx) => {
        const [removed] = await tx
          .update(propertyPhotos)
          .set({ deletedAt: new Date(), isCover: false })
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
        await writeCover(tx, propertyId, cover)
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

    async restore({ propertyId, photoId, position, isCover }) {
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
          .returning({ mediaId: propertyPhotos.mediaId })
        if (!restored) return false
        if (isCover) await writeCover(tx, propertyId, restored.mediaId)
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
