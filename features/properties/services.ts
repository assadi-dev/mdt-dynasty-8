import type { z } from "zod"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { PropertiesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import type { PropertyPhoto } from "@/features/property-photos/dto/schema"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { ValidationError } from "@/lib/errors"

import type {
  ManyPropertiesResult,
  Property,
  PropertyData,
  PropertyDataDto,
} from "./dto/schema"
import { propertiesValidator } from "./dto/validator"
import type { PropertiesSqlData } from "./entities/repository"
import type { PropertiesServices } from "./entities/services"
import { PropertiesReadRepositoriesImpl } from "./repositories/read"
import { PropertiesWriteRepositoriesImpl } from "./repositories/write"

const PROPERTY_NOT_FOUND = "Bien introuvable."
const TYPE_NOT_FOUND = "Type de propriété introuvable."
const CATEGORY_NOT_FOUND = "Catégorie de bien introuvable."
const NO_PHOTO_TO_GO_ONLINE =
  "Ajoutez au moins une photo avant de mettre le bien en ligne."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function propertyFactory(
  row: PropertiesSqlInfer,
  photos: PropertyPhoto[]
): Property {
  return {
    id: row.id,
    name: row.name,
    typeId: row.typeId,
    categoryId: row.categoryId,
    tagline: row.tagline,
    description: row.description,
    isFurnished: row.isFurnished,
    chestType: row.chestType,
    chestCapacity: row.chestCapacity,
    address: row.address,
    mapView: row.mapView ?? null,
    commercialMode: row.commercialMode,
    rentalPrice: row.rentalPrice,
    salePrice: row.salePrice,
    isOnline: row.isOnline,
    isAvailable: row.isAvailable,
    photos,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

// Le bien tel que la base le tient, rendu à la forme que le schéma de données attend : c'est sur elle
// que la modification partielle s'applique avant d'être revérifiée. Une capacité à 0 (pas de coffre)
// est un champ vide pour le schéma, comme dans le formulaire.
function dataFactory(row: PropertiesSqlInfer): PropertyDataDto {
  return {
    name: row.name,
    typeId: row.typeId,
    categoryId: row.categoryId,
    tagline: row.tagline,
    description: row.description,
    isFurnished: row.isFurnished,
    chestType: row.chestType,
    chestCapacity: row.chestCapacity || null,
    address: row.address,
    mapView: row.mapView,
    commercialMode: row.commercialMode,
    rentalPrice: row.rentalPrice,
    salePrice: row.salePrice,
    isOnline: row.isOnline,
    isAvailable: row.isAvailable,
  }
}

// Les données validées, telles que la base les écrit. Les photos n'en font pas partie : elles sont
// à la feature `property-photos` (la première est la couverture).
function rowFactory(data: PropertyData): PropertiesSqlData {
  return {
    name: data.name,
    typeId: data.typeId,
    categoryId: data.categoryId,
    tagline: data.tagline,
    description: data.description,
    isFurnished: data.isFurnished,
    chestType: data.chestType,
    chestCapacity: data.chestCapacity,
    address: data.address,
    mapView: data.mapView,
    commercialMode: data.commercialMode,
    rentalPrice: data.rentalPrice,
    salePrice: data.salePrice,
    isOnline: data.isOnline,
    isAvailable: data.isAvailable,
  }
}

// Un id absent des biens traités n'existe pas ou est supprimé ; une règle (un bien sans photo ne se met pas
// en ligne) ajoute sa propre raison dans `reasons`. Les deux listes gardent l'ordre de la demande.
function manyResultFactory(
  ids: string[],
  processed: Set<string>,
  reasons: Map<string, string> = new Map()
): ManyPropertiesResult {
  return {
    success: ids.filter((id) => processed.has(id)),
    fail: ids
      .filter((id) => !processed.has(id))
      .map((id) => ({ id, reason: reasons.get(id) ?? PROPERTY_NOT_FOUND })),
  }
}

// Un type ou une catégorie inconnus dans le corps d'une requête sont une erreur de saisie (400), pas
// une ressource introuvable (404). Passer par les services de ces features demande aussi
// `property-type:read` et `property-category:read`.
async function assertReference(check: () => Promise<unknown>, message: string) {
  try {
    await check()
  } catch (error) {
    if (error instanceof NotFound) throw new BadRequest(message)
    throw error
  }
}

// Sans catégorie (`null`), il n'y a rien à vérifier.
async function assertReferences(
  { typeId, categoryId }: { typeId: string; categoryId: string | null },
  except?: { typeId: string; categoryId: string | null }
) {
  if (typeId !== except?.typeId) {
    await assertReference(
      () => PropertyTypesServicesImpl.getById(typeId),
      TYPE_NOT_FOUND
    )
  }
  if (categoryId !== null && categoryId !== except?.categoryId) {
    await assertReference(
      () => PropertyCategoriesServicesImpl.getById(categoryId),
      CATEGORY_NOT_FOUND
    )
  }
}

export const PropertiesServicesImpl: PropertiesServices = {
  async getById(id) {
    await AccountsServicesImpl.requirePermission("property:read")
    const propertyId = unwrap(propertiesValidator.validateId(id))
    const row = await PropertiesReadRepositoriesImpl.findById(propertyId)
    if (!row) throw new NotFound(PROPERTY_NOT_FOUND)
    return propertyFactory(row, await PropertyPhotosServicesImpl.list(row.id))
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("property:read")
    const params = unwrap(propertiesValidator.validateList(query))
    const { rows, total } =
      await PropertiesReadRepositoriesImpl.findPage(params)
    // Les photos de toute la page, en une seule lecture.
    const photos = await PropertyPhotosServicesImpl.listMany(
      rows.map((row) => row.id)
    )
    return toPaginated(
      rows.map((row) => propertyFactory(row, photos[row.id] ?? [])),
      total,
      params
    )
  },

  async create(dto) {
    await AccountsServicesImpl.requirePermission("property:create")
    const { photos, ...data } = unwrap(propertiesValidator.validateCreate(dto))
    await assertReferences(data)

    const created = await PropertiesWriteRepositoriesImpl.create(
      rowFactory(data)
    )
    try {
      // Les photos sont de la feature `property-photos` (ses règles, ses droits) ; la première est la couverture.
      const attached = await PropertyPhotosServicesImpl.attach(created.id, {
        mediaIds: photos.map((photo) => photo.id),
      })
      return propertyFactory(created, attached)
    } catch (error) {
      // Pas de bien sans ses photos : le bien créé n'est pas gardé.
      await PropertiesWriteRepositoriesImpl.delete(created.id)
      throw error
    }
  },

  async update(id, dto) {
    await AccountsServicesImpl.requirePermission("property:update")
    const propertyId = unwrap(propertiesValidator.validateId(id))
    const { photos: photoInputs, ...changes } = unwrap(
      propertiesValidator.validateUpdate(dto)
    )
    const current = await PropertiesReadRepositoriesImpl.findById(propertyId)
    if (!current) throw new NotFound(PROPERTY_NOT_FOUND)

    // Les règles qui lient plusieurs champs se vérifient sur le bien entier, modification faite
    // (changer de mode remet l'autre prix à 0, par exemple).
    const data = unwrap(
      propertiesValidator.validateData({ ...dataFactory(current), ...changes })
    )
    await assertReferences(data, current)
    // Un bien en ligne a toujours une photo (sa première est sa couverture) : celles qu'on envoie, sinon
    // celles qu'il a.
    const currentPhotos = await PropertyPhotosServicesImpl.list(propertyId)
    const photoCount = photoInputs ? photoInputs.length : currentPhotos.length
    if (data.isOnline && !current.isOnline && photoCount === 0) {
      throw new Conflict(NO_PHOTO_TO_GO_ONLINE)
    }

    // Les photos d'abord : c'est ce qui peut refuser (média inconnu), et un nouvel essai après un échec du
    // reste est sans effet sur elles (la même liste redonne la même liste). Une feature à part, ses règles
    // et ses droits (`property:update`).
    const photos = photoInputs
      ? await PropertyPhotosServicesImpl.replace(propertyId, {
          mediaIds: photoInputs.map((photo) => photo.id),
        })
      : currentPhotos

    const row = await PropertiesWriteRepositoriesImpl.update(
      propertyId,
      rowFactory(data)
    )
    if (!row) throw new NotFound(PROPERTY_NOT_FOUND)
    return propertyFactory(row, photos)
  },

  async delete(id) {
    await AccountsServicesImpl.requirePermission("property:delete")
    const propertyId = unwrap(propertiesValidator.validateId(id))
    if (!(await PropertiesWriteRepositoriesImpl.delete(propertyId))) {
      throw new NotFound(PROPERTY_NOT_FOUND)
    }
  },

  async deleteMany(dto) {
    await AccountsServicesImpl.requirePermission("property:delete")
    const { ids } = unwrap(propertiesValidator.validateDeleteMany(dto))
    const deleted = new Set(
      await PropertiesWriteRepositoriesImpl.deleteMany(ids)
    )
    return manyResultFactory(ids, deleted)
  },

  async setAvailableMany(dto) {
    await AccountsServicesImpl.requirePermission("property:update")
    const { ids, isAvailable } = unwrap(
      propertiesValidator.validateSetAvailableMany(dto)
    )
    const updated = new Set(
      await PropertiesWriteRepositoriesImpl.updateManyFlags(ids, {
        isAvailable,
      })
    )
    return manyResultFactory(ids, updated)
  },

  async setOnlineMany(dto) {
    await AccountsServicesImpl.requirePermission("property:update")
    const { ids, isOnline } = unwrap(
      propertiesValidator.validateSetOnlineMany(dto)
    )
    if (!isOnline) {
      const updated = new Set(
        await PropertiesWriteRepositoriesImpl.updateManyFlags(ids, {
          isOnline: false,
        })
      )
      return manyResultFactory(ids, updated)
    }

    // Un bien en ligne a toujours une photo (sa première est sa couverture) : un bien hors ligne sans photo
    // est refusé, les autres passent. Un bien déjà en ligne reste un succès, photo ou non (rien ne change).
    const photos = await PropertyPhotosServicesImpl.listMany(ids)
    const withoutPhoto = ids.filter((id) => (photos[id]?.length ?? 0) === 0)
    const existing = new Map(
      (withoutPhoto.length > 0
        ? await PropertiesReadRepositoriesImpl.findByIds(withoutPhoto)
        : []
      ).map((row) => [row.id, row])
    )
    const refused = new Set(
      withoutPhoto.filter((id) => existing.get(id)?.isOnline === false)
    )
    const updated = new Set(
      await PropertiesWriteRepositoriesImpl.updateManyFlags(
        ids.filter((id) => !refused.has(id)),
        { isOnline: true }
      )
    )
    return manyResultFactory(
      ids,
      updated,
      new Map([...refused].map((id) => [id, NO_PHOTO_TO_GO_ONLINE]))
    )
  },
}
