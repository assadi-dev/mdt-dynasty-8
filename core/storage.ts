export const S3_STORAGE_KEY = {
  photos: "photos",
  videos: "videos",
  documents: "documents",
} as const

export type S3StorageKey = (typeof S3_STORAGE_KEY)[keyof typeof S3_STORAGE_KEY]
