import type { z } from "zod"

import { BadRequest } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { ValidationError } from "@/lib/errors"

import {
  GALLERY_PROPERTIES_SHOWN,
  type GalleryProperty,
  type ManagedGallery,
} from "./dto/schema"
import { galleryValidator } from "./dto/validator"
import type { GalleryPropertyRow } from "./entities/repository"
import type { GalleryServices } from "./entities/services"
import { GalleryReadRepositoriesImpl as read } from "./repositories/read"
import { GalleryWriteRepositoriesImpl as write } from "./repositories/write"

const CATEGORY_NOT_FOUND = "Une catégorie de la galerie est introuvable."
const PROPERTY_NOT_FOUND = "Un bien de la galerie est introuvable."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// Les biens de chaque catégorie, par id de catégorie (l'ordre de lecture est conservé).
function groupFactory(rows: GalleryPropertyRow[]) {
  const groups = new Map<string, GalleryPropertyRow[]>()
  for (const row of rows) {
    groups.set(row.categoryId, [...(groups.get(row.categoryId) ?? []), row])
  }
  return groups
}

function publicPropertyFactory(
  row: GalleryPropertyRow,
  coverUrls: Record<string, string>
): GalleryProperty {
  return {
    id: row.id,
    name: row.name,
    status: row.isAvailable ? "available" : "unavailable",
    coverUrl: coverUrls[row.id] ?? null,
  }
}

async function managedGalleryFactory(): Promise<ManagedGallery> {
  const categories = await read.findCategories()
  const rows = await read.findProperties(categories.map(({ id }) => id))
  const coverUrls = await PropertyPhotosServicesImpl.uncheckedCoverUrls([
    ...new Set(rows.map(({ id }) => id)),
  ])
  const groups = groupFactory(rows)
  return categories.map((category) => ({
    ...category,
    properties: (groups.get(category.id) ?? []).map(
      ({ id, name, isOnline, isAvailable }) => ({
        id,
        name,
        isOnline,
        isAvailable,
        coverUrl: coverUrls[id] ?? null,
      })
    ),
  }))
}

async function assertExisting(
  ids: string[],
  findExisting: (ids: string[]) => Promise<string[]>,
  message: string
) {
  const unique = [...new Set(ids)]
  const found = new Set(await findExisting(unique))
  if (unique.some((id) => !found.has(id))) throw new BadRequest(message)
}

export const GalleryServicesImpl: GalleryServices = {
  async collections() {
    const categories = (await read.findCategories()).filter(
      ({ isVisible }) => isVisible
    )
    const rows = await read.findProperties(categories.map(({ id }) => id))
    const groups = groupFactory(rows.filter(({ isOnline }) => isOnline))
    // Les premiers biens **en ligne** : un bien hors ligne laisse sa place au suivant. Une catégorie sans bien en ligne
    // ne se montre pas.
    const shown = categories.flatMap((category) => {
      const properties = (groups.get(category.id) ?? []).slice(
        0,
        GALLERY_PROPERTIES_SHOWN
      )
      return properties.length > 0 ? [{ category, properties }] : []
    })
    const [coverUrls, counts] = await Promise.all([
      PropertyPhotosServicesImpl.uncheckedCoverUrls([
        ...new Set(
          shown.flatMap(({ properties }) => properties.map(({ id }) => id))
        ),
      ]),
      read.countAvailable(shown.map(({ category }) => category.id)),
    ])
    const availableCounts = new Map(
      counts.map(({ categoryId, count }) => [categoryId, count])
    )
    return shown.map(({ category, properties }) => ({
      id: category.id,
      name: category.name,
      availableCount: availableCounts.get(category.id) ?? 0,
      properties: properties.map((row) =>
        publicPropertyFactory(row, coverUrls)
      ),
    }))
  },

  async manage() {
    await AccountsServicesImpl.requirePermission("manage-catalog:read")
    return managedGalleryFactory()
  },

  async options() {
    await AccountsServicesImpl.requirePermission("manage-catalog:read")
    const [categories, rows] = await Promise.all([
      read.findCategoryOptions(),
      read.findOnlineProperties(),
    ])
    const coverUrls = await PropertyPhotosServicesImpl.uncheckedCoverUrls(
      rows.map(({ id }) => id)
    )
    return {
      categories,
      properties: rows.map((row) => ({
        ...row,
        coverUrl: coverUrls[row.id] ?? null,
      })),
    }
  },

  async publish(dto) {
    await AccountsServicesImpl.requirePermission("manage-catalog:update")
    const { categories } = unwrap(galleryValidator.validatePublish(dto))
    await assertExisting(
      categories.map(({ categoryId }) => categoryId),
      read.findExistingCategoryIds,
      CATEGORY_NOT_FOUND
    )
    await assertExisting(
      categories.flatMap(({ propertyIds }) => propertyIds),
      read.findExistingPropertyIds,
      PROPERTY_NOT_FOUND
    )
    await write.replace(categories)
    return managedGalleryFactory()
  },
}
