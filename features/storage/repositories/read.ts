import {
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

import { S3_CLIENT } from "@/lib/s3-storage"

import type { IStorageReadRepository } from "../entities/repository"

// L'erreur d'un `HeadObject` sur une clé absente : le SDK la nomme `NotFound` (404, sans corps).
function isNotFound(error: unknown) {
  const { name, $metadata } = (error ?? {}) as {
    name?: string
    $metadata?: { httpStatusCode?: number }
  }
  return (
    name === "NotFound" ||
    name === "NoSuchKey" ||
    $metadata?.httpStatusCode === 404
  )
}

export const StorageReadRepositoriesImpl: IStorageReadRepository = {
  async exists({ bucket, key }) {
    try {
      await S3_CLIENT.send(new HeadObjectCommand({ Bucket: bucket, Key: key }))
      return true
    } catch (error) {
      if (isNotFound(error)) return false
      throw error
    }
  },

  async getObject({ bucket, key, range, signal }) {
    try {
      const response = await S3_CLIENT.send(
        new GetObjectCommand({ Bucket: bucket, Key: key, Range: range }),
        { abortSignal: signal }
      )
      // Le corps de S3 est un flux Node : on en tire un flux Web, que `Response` sait renvoyer tel quel.
      if (!response.Body) throw new Error("Le stockage n'a rien renvoyé.")
      return {
        body: response.Body.transformToWebStream(),
        size: response.ContentLength ?? 0,
        // `ContentRange` n'est présent que pour une plage (réponse 206).
        contentRange: response.ContentRange ?? null,
        etag: response.ETag?.replace(/"/g, "") ?? null,
      }
    } catch (error) {
      if (isNotFound(error)) return null
      throw error
    }
  },

  async presignGet({ bucket, key, expiresIn }) {
    return getSignedUrl(
      S3_CLIENT,
      new GetObjectCommand({ Bucket: bucket, Key: key }),
      { expiresIn }
    )
  },

  async listKeys({ bucket, limit }) {
    const { Contents } = await S3_CLIENT.send(
      new ListObjectsV2Command({ Bucket: bucket, MaxKeys: limit })
    )
    return (Contents ?? []).flatMap((object) =>
      object.Key ? [object.Key] : []
    )
  },
}
