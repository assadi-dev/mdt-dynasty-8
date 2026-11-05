import { sql } from "drizzle-orm"

import { db } from "@/db"
import { galleryCategories, propertyGalleries } from "@/db/schemas"

import type { IGalleryWriteRepository } from "../entities/repository"

export const GalleryWriteRepositoriesImpl: IGalleryWriteRepository = {
  async replace(categories) {
    await db.transaction(async (tx) => {
      // Deux publications simultanées passent l'une après l'autre : la dernière gagne, au lieu de se heurter à la clé
      // primaire. Les lectures de l'accueil ne sont pas bloquées.
      await tx.execute(sql`lock table ${galleryCategories} in exclusive mode`)
      // Les biens suivent par la cascade.
      await tx.delete(galleryCategories)

      if (categories.length === 0) return
      await tx.insert(galleryCategories).values(
        categories.map(({ categoryId, isVisible }, index) => ({
          categoryId,
          isVisible,
          position: index + 1,
        }))
      )

      const links = categories.flatMap(({ categoryId, propertyIds }) =>
        propertyIds.map((propertyId, index) => ({
          categoryId,
          propertyId,
          position: index + 1,
        }))
      )
      if (links.length > 0) await tx.insert(propertyGalleries).values(links)
    })
  },
}
