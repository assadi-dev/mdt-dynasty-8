import {
  DeleteBucketCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

import { S3_CLIENT } from "@/lib/s3-storage"

import type { IStorageWriteRepository } from "../entities/repository"

export const StorageWriteRepositoriesImpl: IStorageWriteRepository = {
  async put({ bucket, key, body, contentType }) {
    const { ETag } = await S3_CLIENT.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      })
    )
    // S3 entoure l'empreinte de guillemets (« "9e1f…" »).
    return { etag: ETag ? ETag.replaceAll('"', "") : null }
  },

  async delete({ bucket, key }) {
    await S3_CLIENT.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
  },

  async deleteMany({ bucket, keys }) {
    const { Deleted, Errors } = await S3_CLIENT.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        // `Quiet` faux : S3 rend ce qu'il a supprimé, pas seulement les erreurs.
        Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: false },
      })
    )
    return {
      deleted: (Deleted ?? []).flatMap((object) =>
        object.Key ? [object.Key] : []
      ),
      failed: (Errors ?? []).map((error) => ({
        key: error.Key ?? "",
        message: error.Message ?? error.Code ?? "Suppression refusée.",
      })),
    }
  },

  async deleteBucket({ bucket }) {
    await S3_CLIENT.send(new DeleteBucketCommand({ Bucket: bucket }))
  },

  async presignPut({ bucket, key, expiresIn, contentType }) {
    const url = await getSignedUrl(
      S3_CLIENT,
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
      }),
      {
        expiresIn,
        // Le SDK ne signe pas `Content-Type` par défaut : sans ceci, le client enverrait le type qu'il
        // veut. Signé, le stockage refuse (403) tout autre type que celui qu'on a annoncé.
        signableHeaders: contentType ? new Set(["content-type"]) : undefined,
      }
    )
    const headers: Record<string, string> = contentType
      ? { "Content-Type": contentType }
      : {}
    return { url, headers }
  },
}
