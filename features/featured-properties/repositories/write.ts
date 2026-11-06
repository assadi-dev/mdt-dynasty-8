import { sql } from "drizzle-orm"

import { db } from "@/db"
import { featuredProperties } from "@/db/schemas"

import type { IFeaturedPropertiesWriteRepository } from "../entities/repository"

export const FeaturedPropertiesWriteRepositoriesImpl: IFeaturedPropertiesWriteRepository =
  {
    async replace(propertyIds) {
      await db.transaction(async (tx) => {
        // Deux publications simultanées passent l'une après l'autre : la dernière gagne, au lieu de se heurter aux
        // contraintes. Les lectures de l'accueil ne sont pas bloquées.
        await tx.execute(
          sql`lock table ${featuredProperties} in exclusive mode`
        )
        await tx.delete(featuredProperties)

        if (propertyIds.length === 0) return
        await tx.insert(featuredProperties).values(
          propertyIds.map((propertyId, index) => ({
            propertyId,
            position: index + 1,
          }))
        )
      })
    },
  }
