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
  // Depuis 2025, le SDK ajoute une somme de contrôle (CRC32) à chaque requête, URL pré-signées comprises :
  // l'URL d'envoi porte alors `x-amz-checksum-crc32` (celle d'un corps vide) et un navigateur, qui
  // enverra un autre corps, ne peut pas la satisfaire (S3 et R2 refusent l'envoi). On ne la calcule que
  // quand une opération l'exige (`DeleteObjects`).
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
})
