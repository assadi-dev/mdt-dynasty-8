import type { z } from "zod"

import { BadRequest } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { auditSafely } from "@/lib/audit-safely"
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

// ---- Journal d'audit de la galerie (`decisions/historique-des-actions.md`, catégorie « agence ») ---------------------------------

// La galerie telle que le journal la lit : les catégories dans l'ordre d'affichage, avec leur visibilité et leurs biens dans l'ordre.
type AuditCategory = {
  id: string
  name: string
  isVisible: boolean
  properties: { id: string; name: string }[]
}

// L'avant d'une publication, lu **avant** que la galerie soit remplacée.
async function readForAudit(): Promise<AuditCategory[]> {
  const categories = await read.findCategories()
  const groups = groupFactory(
    await read.findProperties(categories.map(({ id }) => id))
  )
  return categories.map((category) => ({
    ...category,
    properties: (groups.get(category.id) ?? []).map(({ id, name }) => ({
      id,
      name,
    })),
  }))
}

const PROPERTY_SEPARATOR = " › "

// Un bien dans une catégorie : le même bien dans deux catégories est deux éléments.
const placementOf = (category: AuditCategory, property: { id: string }) =>
  `${category.id}:${property.id}`

// Un côté de la comparaison. **L'ordre** n'est que celui des éléments que l'autre côté contient aussi : ajouter ou retirer un élément
// n'est pas réordonner. L'ordre des biens regroupe les biens par catégorie, **les catégories rangées par nom** : réordonner les
// catégories ne change pas l'ordre des biens.
function auditSideFactory(gallery: AuditCategory[], other: AuditCategory[]) {
  const otherCategories = new Set(other.map(({ id }) => id))
  const otherPlacements = new Set(
    other.flatMap((category) =>
      category.properties.map((property) => placementOf(category, property))
    )
  )
  const byName = [...gallery].sort(
    (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
  )
  const reference = ({ id, name }: { id: string; name: string }) => ({
    id,
    name,
  })
  return {
    categories: gallery.map(reference),
    hiddenCategories: gallery
      .filter(({ isVisible }) => !isVisible)
      .map(reference),
    properties: gallery.flatMap((category) =>
      category.properties.map((property) => ({
        id: placementOf(category, property),
        name: `${category.name}${PROPERTY_SEPARATOR}${property.name}`,
      }))
    ),
    categoryOrder: gallery
      .filter(({ id }) => otherCategories.has(id))
      .map(({ name }) => name),
    propertyOrder: byName.flatMap((category) =>
      category.properties
        .filter((property) =>
          otherPlacements.has(placementOf(category, property))
        )
        .map(
          (property) => `${category.name}${PROPERTY_SEPARATOR}${property.name}`
        )
    ),
  }
}

// `gallery.updated` : ce que la publication a changé (catégories et biens ajoutés et retirés, catégories masquées ou montrées, ordre).
// `null` quand rien ne change (republier la même galerie) ou que l'avant n'a pas pu être lu. Les noms des catégories et des biens
// ajoutés et retirés sont cherchables.
function updatedEvent(
  authorId: string | null,
  before: AuditCategory[] | null,
  after: AuditCategory[]
): RecordAuditDto | null {
  if (!before) return null
  const changes = AuditServicesImpl.changes(
    "gallery",
    auditSideFactory(before, after),
    auditSideFactory(after, before)
  )
  if (changes.length === 0) return null
  const names = changes.flatMap((change) =>
    "added" in change && !("chars" in change)
      ? [...change.added, ...change.removed].flatMap((item) =>
          item.name.split(PROPERTY_SEPARATOR)
        )
      : []
  )
  return {
    authorId,
    action: "gallery.updated",
    targetId: null,
    targetLabel: "Galerie",
    searchTerms: [...new Set(names)],
    data: { changes },
  }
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
    const user = await AccountsServicesImpl.requirePermission(
      "manage-catalog:update"
    )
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
    const before = await auditSafely(readForAudit)
    await write.replace(categories)
    const published = await managedGalleryFactory()
    const event = await auditSafely(() =>
      updatedEvent(user.employeeId ?? null, before, published)
    )
    if (event) await AuditServicesImpl.record(event)
    return published
  },
}
