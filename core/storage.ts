export const S3_STORAGE_PREFIXES = {
  photos: "photos",
  videos: "videos",
  documents: "documents",
} as const

export type S3StoragePrefix =
  (typeof S3_STORAGE_PREFIXES)[keyof typeof S3_STORAGE_PREFIXES]
