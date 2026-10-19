import { GetObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

import { S3_CLIENT } from "@/lib/s3-storage"

import type { IStorageReadRepository } from "../entities/repository"

export const StorageReadRepositoriesImpl: IStorageReadRepository = {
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
