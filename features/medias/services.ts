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

// Le fichier d'abord : si le stockage refuse, la ligne reste et l'appel se rejoue. Dans l'ordre inverse,
// un échec du stockage laisserait un objet sans ligne, que plus rien ne retrouve pour le retirer.
async function removeMedia(row: MediasSqlInfer) {
  await StorageServicesImpl.remove(row.key)
  // Faux si un autre appel l'a supprimé entre-temps : pour l'appelant, le fichier n'existe plus.
  if (!(await write.delete(row.id))) throw new NotFound(MEDIA_NOT_FOUND)
}

type RemoveManyOutcome = {
  // Les médias dont le fichier et la ligne sont partis.
  deleted: MediasSqlInfer[]
  // Ceux que le stockage a refusés, avec sa raison : leur ligne est restée.
  failures: { row: MediasSqlInfer; reason: string }[]
}

// Même ordre que `removeMedia`, pour plusieurs médias en un appel au stockage et une requête SQL.
// Un média ni dans `deleted` ni dans `failures` a été supprimé par un autre appel entre-temps.
async function removeMedias(
  rows: MediasSqlInfer[]
): Promise<RemoveManyOutcome> {
  // `removeMany` refuse une liste vide : aucun média trouvé, rien à retirer du stockage.
  const stored =
    rows.length === 0
      ? { success: [], fail: [] }
      : await StorageServicesImpl.removeMany(rows.map((row) => row.key))

  // Seuls les fichiers que le stockage a retirés perdent leur ligne.
  const removedKeys = new Set(stored.success)
  const removedIds = rows
    .filter((row) => removedKeys.has(row.key))
    .map((row) => row.id)
  const deletedIds = new Set(
    removedIds.length === 0 ? [] : await write.deleteMany(removedIds)
  )

  const reasonByKey = new Map(stored.fail.map(({ id, reason }) => [id, reason]))
  return {
    deleted: rows.filter((row) => deletedIds.has(row.id)),
    failures: rows.flatMap((row) => {
      const reason = reasonByKey.get(row.key)
      return reason === undefined ? [] : [{ row, reason }]
    }),
  }
}

// Un élément demandé est supprimé s'il figure parmi `deleted`. Sinon il n'existe pas (ou plus), ou le
// stockage a refusé son fichier. `identify` dit comment l'appelant désigne un média (son id pour
// `deleteMany`, sa clé pour `deleteManyByKeys`). Les deux listes gardent l'ordre de la demande.
function deleteManyResultFactory(
  requested: string[],
  { deleted, failures }: RemoveManyOutcome,
  identify: (row: MediasSqlInfer) => string
): DeleteManyMediasResult {
  const done = new Set(deleted.map(identify))
  const reasons = new Map(
    failures.map(({ row, reason }) => [identify(row), reason])
  )
  return {
    success: requested.filter((item) => done.has(item)),
    fail: requested
      .filter((item) => !done.has(item))
      .map((item) => ({
        id: item,
        reason: reasons.get(item) ?? MEDIA_NOT_FOUND,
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
    //await AccountsServicesImpl.requireUser()
    const mediaId = unwrap(mediasValidator.validateId(id))
    const row = await read.findById(mediaId)
    if (!row) throw new NotFound(MEDIA_NOT_FOUND)
    await removeMedia(row)
  },

  async deleteMany(dto) {
    // await AccountsServicesImpl.requireUser()
    const { ids } = unwrap(mediasValidator.validateDeleteMany(dto))
    const outcome = await removeMedias(await read.findByIds(ids))
    return deleteManyResultFactory(ids, outcome, (row) => row.id)
  },

  async deleteByKey(key) {
    await AccountsServicesImpl.requireUser()
    const row = await read.findByKey(unwrap(mediasValidator.validateKey(key)))
    if (!row) throw new NotFound(MEDIA_NOT_FOUND)
    await removeMedia(row)
  },

  async deleteManyByKeys(dto) {
    // await AccountsServicesImpl.requireUser()
    const { keys } = unwrap(mediasValidator.validateDeleteManyByKeys(dto))
    const outcome = await removeMedias(await read.findByKeys(keys))
    return deleteManyResultFactory(keys, outcome, (row) => row.key)
  },
}
