import type { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import type { MediasSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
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

// Un élément demandé est supprimé s'il figure parmi `deleted` ; sinon il n'existe pas (ou plus). `requested`
// et `deleted` désignent les médias de la même façon (des ids pour `deleteMany`, des clés pour
// `deleteManyByKeys`). Les deux listes gardent l'ordre de la demande.
function deleteManyResultFactory(
  requested: string[],
  deleted: Set<string>
): DeleteManyMediasResult {
  return {
    success: requested.filter((item) => deleted.has(item)),
    fail: requested
      .filter((item) => !deleted.has(item))
      .map((item) => ({ id: item, reason: MEDIA_NOT_FOUND })),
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
    if (!(await write.delete(mediaId))) throw new NotFound(MEDIA_NOT_FOUND)
  },

  async deleteMany(dto) {
    // await AccountsServicesImpl.requireUser()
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
    // await AccountsServicesImpl.requireUser()
    const { keys } = unwrap(mediasValidator.validateDeleteManyByKeys(dto))
    const deleted = new Set(await write.deleteManyByKeys(keys))
    return deleteManyResultFactory(keys, deleted)
  },
}
