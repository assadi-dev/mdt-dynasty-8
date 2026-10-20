import type { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import type { MediasSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { ValidationError } from "@/lib/errors"

import type { DeleteManyMediasResult, Media } from "./dto/schema"
import { mediasValidator } from "./dto/validator"
import type { MediasServices } from "./entities/services"
import { MediasReadRepositoriesImpl as read } from "./repositories/read"
import { MediasWriteRepositoriesImpl as write } from "./repositories/write"

const MEDIA_NOT_FOUND = "Fichier introuvable."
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

// Un id est supprimé s'il figure parmi `deleted`. Sinon il n'existe pas (ou plus), ou le stockage a refusé
// son fichier (`storageFailures`, par id : sa ligne est restée). Les deux listes gardent l'ordre de la
// demande.
function deleteManyResultFactory(
  ids: string[],
  deleted: Set<string>,
  storageFailures: Map<string, string>
): DeleteManyMediasResult {
  return {
    success: ids.filter((id) => deleted.has(id)),
    fail: ids
      .filter((id) => !deleted.has(id))
      .map((id) => ({
        id,
        reason: storageFailures.get(id) ?? MEDIA_NOT_FOUND,
      })),
  }
}

export const MediasServicesImpl: MediasServices = {
  async create(dto) {
    // await AccountsServicesImpl.requireUser()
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

  async delete(id) {
    await AccountsServicesImpl.requireUser()
    const mediaId = unwrap(mediasValidator.validateId(id))
    const row = await read.findById(mediaId)
    if (!row) throw new NotFound(MEDIA_NOT_FOUND)

    // Le fichier d'abord : si le stockage refuse, la ligne reste et l'appel se rejoue. Dans l'ordre inverse,
    // un échec du stockage laisserait un objet sans ligne, que plus rien ne retrouve pour le retirer.
    await StorageServicesImpl.remove(row.key)
    // Faux si un autre appel l'a supprimé entre-temps : pour l'appelant, le fichier n'existe plus.
    if (!(await write.delete(mediaId))) throw new NotFound(MEDIA_NOT_FOUND)
  },

  async deleteMany(dto) {
    await AccountsServicesImpl.requireUser()
    const { ids } = unwrap(mediasValidator.validateDeleteMany(dto))

    const rows = await read.findByIds(ids)
    // `removeMany` refuse une liste vide : aucun média trouvé, rien à retirer du stockage.
    const stored =
      rows.length === 0
        ? { success: [], fail: [] }
        : await StorageServicesImpl.removeMany(rows.map((row) => row.key))

    // Seuls les fichiers que le stockage a retirés perdent leur ligne.
    const removedKeys = new Set(stored.success)
    const idByKey = new Map(rows.map((row) => [row.key, row.id]))
    const storageFailures = new Map(
      stored.fail.flatMap(({ id: key, reason }) => {
        const id = idByKey.get(key)
        return id ? [[id, reason] as const] : []
      })
    )
    const removedIds = rows
      .filter((row) => removedKeys.has(row.key))
      .map((row) => row.id)
    const deleted = new Set(
      removedIds.length === 0 ? [] : await write.deleteMany(removedIds)
    )
    return deleteManyResultFactory(ids, deleted, storageFailures)
  },
}
