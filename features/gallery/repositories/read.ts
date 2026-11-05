import {
  and,
  asc,
  countDistinct,
  eq,
  exists,
  inArray,
  isNull,
  or,
} from "drizzle-orm"

import { db } from "@/db"
import {
  galleryCategories,
  properties,
  propertyCategories,
  propertyGalleries,
} from "@/db/schemas"

import type { IGalleryReadRepository } from "../entities/repository"

export const GalleryReadRepositoriesImpl: IGalleryReadRepository = {
  async findCategories() {
    return db
      .select({
        id: galleryCategories.categoryId,
        name: propertyCategories.name,
        isVisible: galleryCategories.isVisible,
      })
      .from(galleryCategories)
      .innerJoin(
        propertyCategories,
        eq(propertyCategories.id, galleryCategories.categoryId)
      )
      .where(isNull(propertyCategories.deletedAt))
      .orderBy(asc(galleryCategories.position))
  },

  async findProperties(categoryIds) {
    if (categoryIds.length === 0) return []
    return db
      .select({
        categoryId: propertyGalleries.categoryId,
        id: properties.id,
        name: properties.name,
        isOnline: properties.isOnline,
        isAvailable: properties.isAvailable,
      })
      .from(propertyGalleries)
      .innerJoin(properties, eq(properties.id, propertyGalleries.propertyId))
      .where(
        and(
          inArray(propertyGalleries.categoryId, categoryIds),
          isNull(properties.deletedAt)
        )
      )
      .orderBy(
        asc(propertyGalleries.categoryId),
        asc(propertyGalleries.position)
      )
  },

  async countAvailable(categoryIds) {
    if (categoryIds.length === 0) return []
    return db
      .select({
        categoryId: galleryCategories.categoryId,
        count: countDistinct(properties.id),
      })
      .from(galleryCategories)
      .innerJoin(
        properties,
        or(
          eq(properties.categoryId, galleryCategories.categoryId),
          exists(
            db
              .select({ propertyId: propertyGalleries.propertyId })
              .from(propertyGalleries)
              .where(
                and(
                  eq(
                    propertyGalleries.categoryId,
                    galleryCategories.categoryId
                  ),
                  eq(propertyGalleries.propertyId, properties.id)
                )
              )
          )
        )
      )
      .where(
        and(
          inArray(galleryCategories.categoryId, categoryIds),
          eq(properties.isOnline, true),
          eq(properties.isAvailable, true),
          isNull(properties.deletedAt)
        )
      )
      .groupBy(galleryCategories.categoryId)
  },

  async findCategoryOptions() {
    return db
      .select({ id: propertyCategories.id, name: propertyCategories.name })
      .from(propertyCategories)
      .where(isNull(propertyCategories.deletedAt))
      .orderBy(asc(propertyCategories.name), asc(propertyCategories.id))
  },

  async findOnlineProperties() {
    return db
      .select({
        id: properties.id,
        name: properties.name,
        categoryId: properties.categoryId,
        isAvailable: properties.isAvailable,
      })
      .from(properties)
      .where(and(eq(properties.isOnline, true), isNull(properties.deletedAt)))
      .orderBy(asc(properties.name), asc(properties.id))
  },

  async findExistingCategoryIds(ids) {
    if (ids.length === 0) return []
    const rows = await db
      .select({ id: propertyCategories.id })
      .from(propertyCategories)
      .where(
        and(
          inArray(propertyCategories.id, ids),
          isNull(propertyCategories.deletedAt)
        )
      )
    return rows.map((row) => row.id)
  },

  async findExistingPropertyIds(ids) {
    if (ids.length === 0) return []
    const rows = await db
      .select({ id: properties.id })
      .from(properties)
      .where(and(inArray(properties.id, ids), isNull(properties.deletedAt)))
    return rows.map((row) => row.id)
  },
}
