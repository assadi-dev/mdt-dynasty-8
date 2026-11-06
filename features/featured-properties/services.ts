import type { z } from "zod"

import { BadRequest } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { ValidationError } from "@/lib/errors"

import type { FeaturedProperty, ManagedFeaturedProperties } from "./dto/schema"
import { featuredPropertiesValidator } from "./dto/validator"
import type { FeaturedPropertyRow } from "./entities/repository"
import type { FeaturedPropertiesServices } from "./entities/services"
import { FeaturedPropertiesReadRepositoriesImpl as read } from "./repositories/read"
import { FeaturedPropertiesWriteRepositoriesImpl as write } from "./repositories/write"

const PROPERTY_NOT_FOUND = "Un bien d'exception est introuvable."
const PROPERTY_OFFLINE = "Un bien hors ligne ne peut pas être ajouté."
const PROPERTY_WITHOUT_PHOTO = "Un bien sans photo ne peut pas être ajouté."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// La projection publique : rien de l'état interne du bien ne sort de la route ouverte à tout visiteur.
function publicPropertyFactory(
  row: FeaturedPropertyRow,
  coverUrls: Record<string, string>
): FeaturedProperty {
  return {
    id: row.id,
    name: row.name,
    tagline: row.tagline,
    address: row.address,
    isFurnished: row.isFurnished,
    chestType: row.chestType,
    chestCapacity: row.chestCapacity,
    coverUrl: coverUrls[row.id] ?? null,
  }
}

async function managedPropertiesFactory(): Promise<ManagedFeaturedProperties> {
  const rows = await read.findPlaced()
  const coverUrls = await PropertyPhotosServicesImpl.uncheckedCoverUrls(
    rows.map(({ id }) => id)
  )
  return rows.map((row) => ({
    ...publicPropertyFactory(row, coverUrls),
    isOnline: row.isOnline,
    isAvailable: row.isAvailable,
  }))
}

// Tout bien de la liste doit exister. **Seul un nouveau venu** doit aussi être en ligne et avoir une photo : un bien déjà
// placé qui les a perdus garde sa place, sans quoi il empêcherait de réordonner les autres et ne pourrait pas la retrouver
// en revenant.
async function assertPublishable(propertyIds: string[]) {
  const [candidates, placedIds] = await Promise.all([
    read.findCandidates(propertyIds),
    read.findPlacedIds(),
  ])
  const byId = new Map(candidates.map((row) => [row.id, row]))
  if (propertyIds.some((id) => !byId.has(id))) {
    throw new BadRequest(PROPERTY_NOT_FOUND)
  }

  const placed = new Set(placedIds)
  const newcomers = propertyIds.filter((id) => !placed.has(id))
  if (newcomers.some((id) => !byId.get(id)?.isOnline)) {
    throw new BadRequest(PROPERTY_OFFLINE)
  }

  const coverUrls =
    await PropertyPhotosServicesImpl.uncheckedCoverUrls(newcomers)
  if (newcomers.some((id) => !coverUrls[id])) {
    throw new BadRequest(PROPERTY_WITHOUT_PHOTO)
  }
}

export const FeaturedPropertiesServicesImpl: FeaturedPropertiesServices = {
  async collections() {
    const rows = (await read.findPlaced()).filter(({ isOnline }) => isOnline)
    const coverUrls = await PropertyPhotosServicesImpl.uncheckedCoverUrls(
      rows.map(({ id }) => id)
    )
    return rows
      .filter(({ id }) => coverUrls[id])
      .map((row) => publicPropertyFactory(row, coverUrls))
  },

  async manage() {
    await AccountsServicesImpl.requirePermission(
      "manage-property-exceptions:read"
    )
    return managedPropertiesFactory()
  },

  async options() {
    await AccountsServicesImpl.requirePermission(
      "manage-property-exceptions:read"
    )
    const [categories, types, rows] = await Promise.all([
      PropertyCategoriesServicesImpl.visible(),
      PropertyTypesServicesImpl.visible(),
      read.findOnlineProperties(),
    ])
    const coverUrls = await PropertyPhotosServicesImpl.uncheckedCoverUrls(
      rows.map(({ id }) => id)
    )
    return {
      categories,
      types,
      properties: rows.map((row) => ({
        ...row,
        coverUrl: coverUrls[row.id] ?? null,
      })),
    }
  },

  async publish(dto) {
    await AccountsServicesImpl.requirePermission(
      "manage-property-exceptions:update"
    )
    const { propertyIds } = unwrap(
      featuredPropertiesValidator.validatePublish(dto)
    )
    await assertPublishable(propertyIds)
    await write.replace(propertyIds)
    return managedPropertiesFactory()
  },
}
