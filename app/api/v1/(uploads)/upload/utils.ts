import {
  UPLOAD_MIME_TYPES,
  UploadMimeType,
} from "@/features/uploads/dto/schema"

export const generateS3Key = async (prefix: string, file: File) => {
  const extension = UPLOAD_MIME_TYPES[file.type as UploadMimeType]
  const bytes = new Uint8Array(await file.arrayBuffer())
  const tempFileName = `${Date.now()}.${extension}`
  const key = `${prefix}/${tempFileName}`
  return { key, bytes, extension }
}
