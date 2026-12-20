import type { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import type { MediasSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { DecoratorsServicesImpl } from "@/features/decorators/services"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { storageValidator } from "@/features/storage/dto/validator"
import { StorageServicesImpl } from "@/features/storage/services"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import type { DeleteManyMediasResult, Media } from "./dto/schema"
import { mediasValidator } from "./dto/validator"
import type { MediasServices } from "./entities/services"
import { MediasReadRepositoriesImpl as read } from "./repositories/read"
import { MediasWriteRepositoriesImpl as write } from "./repositories/write"

const MEDIA_NOT_FOUND = "Fichier introuvable."
const FILE_NOT_IN_STORAGE = "Le fichier est introuvable dans le stockage."
const KEY_TAKEN = "Un fichier est déjà enregistré sous cette clé."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function mediaFactory(row: MediasSqlInfer): Media {
  return {
    id: row.id,
    originalName: row.originalName,
    size: row.size,
    mimetype: row.mimetype,
    extension: row.extension,
    key: row.key,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

// Un élément demandé est supprimé s'il figure parmi `deleted` ; sinon il n'existe pas (ou plus), ou une règle
// l'a refusé : `reasons` donne alors sa raison (par élément), « Fichier introuvable. » par défaut. `requested`
// et `deleted` désignent les médias de la même façon (des ids pour `deleteMany`, des clés pour
// `deleteManyByKeys`). Les deux listes gardent l'ordre de la demande.
function deleteManyResultFactory(
  requested: string[],
  deleted: Set<string>,
  reasons: Map<string, string> = new Map()
): DeleteManyMediasResult {
  return {
    success: requested.filter((item) => deleted.has(item)),
    fail: requested
      .filter((item) => !deleted.has(item))
      .map((item) => ({
        id: item,
        reason: reasons.get(item) ?? MEDIA_NOT_FOUND,
      })),
  }
}

// Un média se lit **sans compte** s'il est affiché par le catalogue public : une photo active d'un bien en ligne
// (`PropertyPhotosServicesImpl.isPublic`) ou la photo d'un décorateur (`DecoratorsServicesImpl.isPublicPhoto`, la
// liste des décorateurs est publique) ou l'une de ses réalisations (`isPublicWork`, montrées par la même page). Tout autre fichier (photos des employés, documents, photos d'un bien hors
// ligne) exige une session. Une nouvelle source publique (la galerie) s'ajoute ici.
const isPublicMedia = async (mediaId: string) =>
  (await PropertyPhotosServicesImpl.isPublic(mediaId)) ||
  (await DecoratorsServicesImpl.isPublicPhoto(mediaId)) ||
  (await DecoratorsServicesImpl.isPublicWork(mediaId))

export const MediasServicesImpl: MediasServices = {
  async create(dto) {
    await AccountsServicesImpl.requireUser()
    const data = unwrap(mediasValidator.validateCreate(dto))
    const row = await write.create(data)
    if (!row) throw new Conflict(KEY_TAKEN)
    return mediaFactory(row)
  },

  async getById(id) {
    await AccountsServicesImpl.requireUser()
    const row = await read.findById(unwrap(mediasValidator.validateId(id)))
    if (!row) throw new NotFound(MEDIA_NOT_FOUND)
    return mediaFactory(row)
  },

  async getByKey(key) {
    await AccountsServicesImpl.requireUser()
    const row = await read.findByKey(unwrap(mediasValidator.validateKey(key)))
    if (!row) throw new NotFound(MEDIA_NOT_FOUND)
    return mediaFactory(row)
  },

  async getFileByKey({ key, range }, signal) {
    const mediaKey = unwrap(mediasValidator.validateKey(key))
    const currentUser = await AccountsServicesImpl.getCurrentUser()
    const row = await read.findByKey(mediaKey)
    // Sans compte, une clé inconnue et un fichier réservé reçoivent la même réponse : rien n'indique à un
    // visiteur quelles clés existent.
    if (!currentUser && (!row || !(await isPublicMedia(row.id)))) {
      throw new UnauthenticatedError()
    }
    if (!row) throw new NotFound(MEDIA_NOT_FOUND)
    // Un `Range` illisible (autre unité, plusieurs plages, fin avant début) est ignoré : le fichier part entier.
    const validRange = range ? storageValidator.validateRange(range) : undefined
    const file = await StorageServicesImpl.read(
      {
        key: mediaKey,
        range: validRange?.success ? validRange.data : undefined,
      },
      signal
    )
    return { media: mediaFactory(row), file }
  },

  async delete(id) {
    await AccountsServicesImpl.requireUser()
    const mediaId = unwrap(mediasValidator.validateId(id))
    if (!(await write.delete(mediaId))) throw new NotFound(MEDIA_NOT_FOUND)
  },

  async deleteMany(dto) {
    await AccountsServicesImpl.requireUser()
    const { ids } = unwrap(mediasValidator.validateDeleteMany(dto))
    const deleted = new Set(await write.deleteMany(ids))
    return deleteManyResultFactory(ids, deleted)
  },

  async deleteByKey(key) {
    await AccountsServicesImpl.requireUser()
    const validKey = unwrap(mediasValidator.validateKey(key))
    if (!(await write.deleteByKey(validKey))) {
      throw new NotFound(MEDIA_NOT_FOUND)
    }
  },

  async deleteManyByKeys(dto) {
    await AccountsServicesImpl.requireUser()
    const { keys } = unwrap(mediasValidator.validateDeleteManyByKeys(dto))
    const deleted = new Set(await write.deleteManyByKeys(keys))
    return deleteManyResultFactory(keys, deleted)
  },

  async deleteWithFileByKey(key) {
    await AccountsServicesImpl.requireUser()
    const validKey = unwrap(mediasValidator.validateKey(key))
    // Seul un fichier enregistré se retire par cette voie : on ne supprime pas du bucket une clé sans média.
    if (!(await read.findByKey(validKey))) throw new NotFound(MEDIA_NOT_FOUND)

    // Le fichier d'abord : si le stockage refuse, la ligne reste et l'appel se rejoue (`remove` est idempotent).
    // Dans l'ordre inverse, un échec du stockage laisserait un objet sans ligne pour le retrouver.
    if (!(await StorageServicesImpl.exists(validKey))) {
      throw new NotFound(FILE_NOT_IN_STORAGE)
    }
    await StorageServicesImpl.remove(validKey)
    // Faux si un autre appel l'a supprimée entre-temps : pour l'appelant, le fichier n'existe plus.
    if (!(await write.deleteByKey(validKey))) {
      throw new NotFound(MEDIA_NOT_FOUND)
    }
  },

  async deleteManyWithFilesByKeys(dto) {
    await AccountsServicesImpl.requireUser()
    const { keys } = unwrap(mediasValidator.validateDeleteManyByKeys(dto))

    // Seules les clés d'un média enregistré vont au stockage. Les appels du stockage refusent une liste vide :
    // rien à vérifier, rien à retirer.
    const registered = (await read.findByKeys(keys)).map((row) => row.key)
    const { found, missing } =
      registered.length === 0
        ? { found: [], missing: [] }
        : await StorageServicesImpl.existsMany(registered)
    const stored =
      found.length === 0
        ? { success: [], fail: [] }
        : await StorageServicesImpl.removeMany(found)

    // Seuls les fichiers que le stockage a retirés perdent leur ligne.
    const deleted = new Set(
      stored.success.length === 0
        ? []
        : await write.deleteManyByKeys(stored.success)
    )
    const reasons = new Map([
      ...missing.map((key) => [key, FILE_NOT_IN_STORAGE] as const),
      ...stored.fail.map(({ id, reason }) => [id, reason] as const),
    ])
    return deleteManyResultFactory(keys, deleted, reasons)
  },
}
