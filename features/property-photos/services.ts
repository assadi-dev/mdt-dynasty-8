import type { z } from "zod"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

import {
  PROPERTY_PHOTO_RETENTION_DAYS,
  PROPERTY_PHOTOS_MAX,
  type PropertyPhoto,
} from "./dto/schema"
import { propertyPhotosValidator } from "./dto/validator"
import type { PropertyPhotoRow, PropertyState } from "./entities/repository"
import type { PropertyPhotosServices } from "./entities/services"
import { PropertyPhotosReadRepositoriesImpl as read } from "./repositories/read"
import { PropertyPhotosWriteRepositoriesImpl as write } from "./repositories/write"

const PROPERTY_NOT_FOUND = "Bien introuvable."
const PHOTO_NOT_FOUND = "Photo introuvable."
const MEDIA_NOT_FOUND = "Une photo envoyée est introuvable."
const ALREADY_ATTACHED = "Cette photo est déjà parmi les photos du bien."
const TOO_MANY = `Pas plus de ${PROPERTY_PHOTOS_MAX} photos par bien.`
const COVER_NOT_A_PHOTO = "La couverture doit être l'une des photos du bien."
const ORDER_MISMATCH =
  "L'ordre doit reprendre toutes les photos du bien, une seule fois chacune."
const LAST_PHOTO_ONLINE =
  "Un bien en ligne garde au moins une photo : mettez-le hors ligne d'abord."
const RESTORE_EXPIRED =
  "Photo introuvable ou supprimée définitivement (30 jours écoulés)."

const DAY_MS = 24 * 60 * 60 * 1000

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// L'id d'une photo est celui de son média (`dto/schema.ts`).
function photoFactory(row: PropertyPhotoRow): PropertyPhoto {
  return {
    id: row.mediaId,
    name: row.name,
    position: row.position,
    isCover: row.isCover,
  }
}

// Les photos de plusieurs biens, groupées par bien (l'ordre de lecture est conservé).
function groupFactory(rows: PropertyPhotoRow[]) {
  const groups: Record<string, PropertyPhoto[]> = {}
  for (const row of rows) {
    ;(groups[row.propertyId] ??= []).push(photoFactory(row))
  }
  return groups
}

async function requireProperty(propertyId: string): Promise<PropertyState> {
  const property = await read.findProperty(propertyId)
  if (!property) throw new NotFound(PROPERTY_NOT_FOUND)
  return property
}

async function listFactory(propertyId: string) {
  return (await read.findActive(propertyId)).map(photoFactory)
}

export const PropertyPhotosServicesImpl: PropertyPhotosServices = {
  async list(propertyId) {
    await AccountsServicesImpl.requirePermission("property:read")
    const id = unwrap(propertyPhotosValidator.validateId(propertyId))
    await requireProperty(id)
    return listFactory(id)
  },

  async listMany(propertyIds) {
    await AccountsServicesImpl.requirePermission("property:read")
    return groupFactory(await read.findActiveMany(propertyIds))
  },

  async attach(propertyId, dto) {
    await AccountsServicesImpl.requirePermission("property:update")
    const id = unwrap(propertyPhotosValidator.validateId(propertyId))
    const { mediaIds, coverMediaId } = unwrap(
      propertyPhotosValidator.validateAttach(dto)
    )
    const property = await requireProperty(id)

    const existing = await read.findActive(id)
    const existingIds = new Set(existing.map((photo) => photo.mediaId))
    if (mediaIds.some((mediaId) => existingIds.has(mediaId))) {
      throw new Conflict(ALREADY_ATTACHED)
    }
    if (existing.length + mediaIds.length > PROPERTY_PHOTOS_MAX) {
      throw new BadRequest(TOO_MANY)
    }
    const found = new Set(await read.findExistingMediaIds(mediaIds))
    if (mediaIds.some((mediaId) => !found.has(mediaId))) {
      throw new BadRequest(MEDIA_NOT_FOUND)
    }
    if (
      coverMediaId &&
      !existingIds.has(coverMediaId) &&
      !mediaIds.includes(coverMediaId)
    ) {
      throw new BadRequest(COVER_NOT_A_PHOTO)
    }

    await write.attach({
      propertyId: id,
      mediaIds,
      firstPosition: existing.length + 1,
      // Sans couverture demandée, un bien qui n'en a pas prend sa première photo ajoutée.
      coverMediaId:
        coverMediaId ?? (property.coverMediaId ? undefined : mediaIds[0]),
    })
    return listFactory(id)
  },

  async remove(propertyId, mediaId) {
    await AccountsServicesImpl.requirePermission("property:update")
    const id = unwrap(propertyPhotosValidator.validateId(propertyId))
    const photoId = unwrap(propertyPhotosValidator.validateId(mediaId))
    const property = await requireProperty(id)

    const photos = await read.findActive(id)
    if (!photos.some((photo) => photo.mediaId === photoId)) {
      throw new NotFound(PHOTO_NOT_FOUND)
    }
    if (photos.length === 1 && property.isOnline) {
      throw new Conflict(LAST_PHOTO_ONLINE)
    }
    // Retirer la couverture donne la place à la photo qui la suit par rang (la précédente si c'était la
    // dernière) ; sans autre photo, le bien n'a plus de couverture.
    const wasCover = property.coverMediaId === photoId
    const index = photos.findIndex((photo) => photo.mediaId === photoId)
    const next = photos[index + 1] ?? photos[index - 1]
    await write.remove({
      propertyId: id,
      mediaId: photoId,
      coverMediaId: wasCover ? (next?.mediaId ?? null) : undefined,
    })
  },

  async reorder(propertyId, dto) {
    await AccountsServicesImpl.requirePermission("property:update")
    const id = unwrap(propertyPhotosValidator.validateId(propertyId))
    const { ids } = unwrap(propertyPhotosValidator.validateReorder(dto))
    await requireProperty(id)

    const photos = await read.findActive(id)
    const current = new Set(photos.map((photo) => photo.mediaId))
    if (
      ids.length !== current.size ||
      ids.some((mediaId) => !current.has(mediaId))
    ) {
      throw new BadRequest(ORDER_MISMATCH)
    }
    await write.reorder(id, ids)
    return listFactory(id)
  },

  async setCover(propertyId, mediaId) {
    await AccountsServicesImpl.requirePermission("property:update")
    const id = unwrap(propertyPhotosValidator.validateId(propertyId))
    const photoId = unwrap(propertyPhotosValidator.validateId(mediaId))
    await requireProperty(id)

    const photos = await read.findActive(id)
    if (!photos.some((photo) => photo.mediaId === photoId)) {
      throw new NotFound(PHOTO_NOT_FOUND)
    }
    await write.setCover(id, photoId)
    return listFactory(id)
  },

  async restore(propertyId, mediaId) {
    await AccountsServicesImpl.requirePermission("property:update")
    const id = unwrap(propertyPhotosValidator.validateId(propertyId))
    const photoId = unwrap(propertyPhotosValidator.validateId(mediaId))
    const property = await requireProperty(id)

    const removed = await read.findRemoved(id, photoId)
    const limit = Date.now() - PROPERTY_PHOTO_RETENTION_DAYS * DAY_MS
    if (!removed || removed.deletedAt.getTime() < limit) {
      throw new NotFound(RESTORE_EXPIRED)
    }
    const existing = await read.findActive(id)
    if (existing.some((photo) => photo.mediaId === photoId)) {
      throw new Conflict(ALREADY_ATTACHED)
    }
    if (existing.length >= PROPERTY_PHOTOS_MAX) {
      throw new BadRequest(TOO_MANY)
    }
    // Le fichier a pu disparaître entre-temps : on ne remet pas une photo sans média.
    const found = await read.findExistingMediaIds([photoId])
    if (found.length === 0) throw new NotFound(RESTORE_EXPIRED)

    await write.restore({
      propertyId: id,
      photoId: removed.id,
      position: existing.length + 1,
      // Un bien sans couverture reprend la photo restaurée ; sinon la couverture ne bouge pas.
      coverMediaId: property.coverMediaId ? undefined : photoId,
    })
    return listFactory(id)
  },

  async purgeExpired() {
    await AccountsServicesImpl.requirePermission("property:delete")
    return write.purgeBefore(
      new Date(Date.now() - PROPERTY_PHOTO_RETENTION_DAYS * DAY_MS)
    )
  },
}
