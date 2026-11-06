import { and, asc, eq, inArray, isNull } from "drizzle-orm"

import { db } from "@/db"
import { featuredProperties, properties } from "@/db/schemas"

import type { IFeaturedPropertiesReadRepository } from "../entities/repository"

const CARD_COLUMNS = {
  id: properties.id,
  name: properties.name,
  tagline: properties.tagline,
  address: properties.address,
  isFurnished: properties.isFurnished,
  chestType: properties.chestType,
  chestCapacity: properties.chestCapacity,
}

export const FeaturedPropertiesReadRepositoriesImpl: IFeaturedPropertiesReadRepository =
  {
    async findPlaced() {
      return db
        .select({
          ...CARD_COLUMNS,
          isOnline: properties.isOnline,
          isAvailable: properties.isAvailable,
        })
        .from(featuredProperties)
        .innerJoin(properties, eq(properties.id, featuredProperties.propertyId))
        .where(isNull(properties.deletedAt))
        .orderBy(asc(featuredProperties.position))
    },

    async findPlacedIds() {
      const rows = await db
        .select({ id: featuredProperties.propertyId })
        .from(featuredProperties)
      return rows.map((row) => row.id)
    },

    async findOnlineProperties() {
      return db
        .select({
          ...CARD_COLUMNS,
          typeId: properties.typeId,
          categoryId: properties.categoryId,
          isAvailable: properties.isAvailable,
        })
        .from(properties)
        .where(and(eq(properties.isOnline, true), isNull(properties.deletedAt)))
        .orderBy(asc(properties.name), asc(properties.id))
    },

    async findCandidates(ids) {
      if (ids.length === 0) return []
      return db
        .select({ id: properties.id, isOnline: properties.isOnline })
        .from(properties)
        .where(and(inArray(properties.id, ids), isNull(properties.deletedAt)))
    },
  }
