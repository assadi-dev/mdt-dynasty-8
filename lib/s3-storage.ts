import { ENV } from "@/core/env"
import { S3Client } from "@aws-sdk/client-s3"

export const S3_CLIENT = new S3Client({
  endpoint: ENV.S3_ENDPOINT,
  region: ENV.S3_REGION,
  credentials: {
    accessKeyId: ENV.S3_ACCESS_KEY,
    secretAccessKey: ENV.S3_SECRET_KEY,
  },
  forcePathStyle: true, // ⚠️ Obligatoire pour MinIO
})
