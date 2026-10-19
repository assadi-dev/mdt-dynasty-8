import type { z } from "zod"

import { ENV } from "@/core/env"
import {
  BadGateway,
  BadRequest,
  Conflict,
  NotFound,
  ServiceUnavailable,
} from "@/core/http/http-errors"
import { ValidationError } from "@/lib/errors"

import {
  STORAGE_DELETE_BATCH_SIZE,
  type PresignedUrl,
  type RemoveManyResult,
  type StoredObject,
} from "./dto/schema"
import { storageValidator } from "./dto/validator"
import type { StorageServices } from "./entities/services"
import { StorageReadRepositoriesImpl as read } from "./repositories/read"
import { StorageWriteRepositoriesImpl as write } from "./repositories/write"

const PUT_FAILED = "Impossible d'enregistrer le fichier."
const REMOVE_FAILED = "Impossible de retirer le fichier."
const PRESIGN_FAILED = "Impossible de préparer l'adresse du fichier."
const CLEAR_FAILED = "Impossible de vider le stockage."
const DELETE_BUCKET_FAILED = "Impossible de supprimer le bucket."
const UNREACHABLE = "Le stockage est injoignable."
const NOT_APP_BUCKET =
  "Seul le bucket de l'application peut être vidé ou supprimé."
const BUCKET_NOT_EMPTY = "Le bucket n'est pas vide : videz-le d'abord."
const BUCKET_NOT_FOUND = "Bucket introuvable."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// Les erreurs réseau du SDK (stockage éteint, injoignable, trop lent) : le service est indisponible (503),
// à la différence d'un refus de S3 (clé, droits, bucket absent…), qui est une mauvaise réponse (502).
const UNREACHABLE_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "EHOSTUNREACH",
  "TimeoutError",
  "RequestTimeout",
  "NetworkingError",
])

function isUnreachable(error: unknown) {
  if (typeof error !== "object" || error === null) return false
  const { name, code, cause } = error as {
    name?: string
    code?: string
    cause?: { code?: string }
  }
  return [name, code, cause?.code].some(
    (value) => value !== undefined && UNREACHABLE_CODES.has(value)
  )
}

// Une opération du SDK, dont l'échec devient une erreur HTTP sans détail du SDK (message, clé secrète,
// adresse interne : rien de tout cela ne doit remonter jusqu'au client). `known` : les refus de S3 qu'on
// sait dire, par nom d'erreur (`NoSuchBucket`…) ; tout le reste est une mauvaise réponse (502), ou un
// stockage injoignable (503).
async function call<T>(
  operation: () => Promise<T>,
  failure: string,
  known: Record<string, () => Error> = {}
) {
  try {
    return await operation()
  } catch (error) {
    const name = (error as { name?: string } | null)?.name
    if (name !== undefined && name in known) throw known[name]()
    throw isUnreachable(error)
      ? new ServiceUnavailable(UNREACHABLE)
      : new BadGateway(failure)
  }
}

function byteLength(body: string | Uint8Array) {
  return typeof body === "string" ? Buffer.byteLength(body) : body.byteLength
}

// Les clés rangées en lots d'au plus `size`, dans l'ordre : une suppression groupée de S3 en prend 1000.
function batchFactory<T>(items: readonly T[], size: number) {
  const batches: T[][] = []
  for (let start = 0; start < items.length; start += size) {
    batches.push(items.slice(start, start + size))
  }
  return batches
}

// Une clé que S3 n'a pas donnée comme supprimée est un échec : refusée par S3 (motif générique, jamais le
// message du SDK), ou dans un lot dont la requête a échoué (`batchFailures`, le message de l'erreur HTTP).
// Les deux listes gardent l'ordre de la demande.
function removeManyResultFactory(
  keys: string[],
  removed: Set<string>,
  batchFailures: Map<string, string>
): RemoveManyResult {
  return {
    success: keys.filter((key) => removed.has(key)),
    fail: keys
      .filter((key) => !removed.has(key))
      .map((key) => ({
        id: key,
        reason: batchFailures.get(key) ?? REMOVE_FAILED,
      })),
  }
}

export const StorageServicesImpl: StorageServices = {
  async put(dto) {
    const { key, body, contentType } = unwrap(storageValidator.validatePut(dto))
    const bucket = ENV.S3_BUCKET

    const { etag } = await call(
      () => write.put({ bucket, key, body, contentType }),
      PUT_FAILED
    )
    return {
      bucket,
      key,
      size: byteLength(body),
      contentType,
      etag,
    } satisfies StoredObject
  },

  async remove(key) {
    const validKey = unwrap(storageValidator.validateKey(key))
    await call(
      () => write.delete({ bucket: ENV.S3_BUCKET, key: validKey }),
      REMOVE_FAILED
    )
  },

  async removeMany(keys) {
    const validKeys = unwrap(storageValidator.validateKeys(keys))
    const bucket = ENV.S3_BUCKET

    const removed = new Set<string>()
    const batchFailures = new Map<string, string>()
    // Un lot après l'autre : un lot qui échoue ne retient pas les suivants, et le résultat dit ce qui est
    // parti. S3 range une clé absente parmi les supprimées : retirer deux fois ne lève rien.
    for (const batch of batchFactory(validKeys, STORAGE_DELETE_BATCH_SIZE)) {
      try {
        const result = await call(
          () => write.deleteMany({ bucket, keys: batch }),
          REMOVE_FAILED
        )
        for (const key of result.deleted) removed.add(key)
      } catch (error) {
        // `call` ne lève que des erreurs HTTP au message sans détail du SDK.
        const reason = error instanceof Error ? error.message : REMOVE_FAILED
        for (const key of batch) batchFailures.set(key, reason)
      }
    }
    return removeManyResultFactory(validKeys, removed, batchFailures)
  },

  async presign(dto) {
    const { key, operation, expiresIn, contentType } = unwrap(
      storageValidator.validatePresign(dto)
    )
    const bucket = ENV.S3_BUCKET
    // L'instant est pris avant la signature : l'adresse ne vaut jamais plus longtemps que ce qu'on dit.
    const expiresAt = new Date(Date.now() + expiresIn * 1000)

    if (operation === "upload") {
      const { url, headers } = await call(
        () => write.presignPut({ bucket, key, expiresIn, contentType }),
        PRESIGN_FAILED
      )
      return {
        key,
        method: "PUT",
        url,
        headers,
        expiresAt,
      } satisfies PresignedUrl
    }
    const url = await call(
      () => read.presignGet({ bucket, key, expiresIn }),
      PRESIGN_FAILED
    )
    return {
      key,
      method: "GET",
      url,
      headers: {},
      expiresAt,
    } satisfies PresignedUrl
  },

  async clear(dto) {
    const { bucket } = unwrap(storageValidator.validateClear(dto))
    if (bucket !== ENV.S3_BUCKET) throw new BadRequest(NOT_APP_BUCKET)

    let deleted = 0
    // Après chaque lot supprimé, la première page de la liste est ce qui reste : on la relit jusqu'à ce
    // qu'elle soit vide.
    for (;;) {
      const keys = await call(
        () => read.listKeys({ bucket, limit: STORAGE_DELETE_BATCH_SIZE }),
        CLEAR_FAILED
      )
      if (keys.length === 0) return { bucket, deleted }

      const result = await call(
        () => write.deleteMany({ bucket, keys }),
        CLEAR_FAILED
      )
      deleted += result.deleted.length
      // Un objet refusé reviendrait à chaque lecture de la liste : on s'arrête au lieu de boucler.
      if (result.failed.length > 0 || result.deleted.length === 0) {
        throw new BadGateway(CLEAR_FAILED)
      }
    }
  },

  async delete(dto) {
    const { bucket } = unwrap(storageValidator.validateDeleteBucket(dto))
    if (bucket !== ENV.S3_BUCKET) throw new BadRequest(NOT_APP_BUCKET)

    await call(() => write.deleteBucket({ bucket }), DELETE_BUCKET_FAILED, {
      BucketNotEmpty: () => new Conflict(BUCKET_NOT_EMPTY),
      NoSuchBucket: () => new NotFound(BUCKET_NOT_FOUND),
    })
  },
}
