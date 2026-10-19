import {
  clearBucketSchema,
  deleteBucketSchema,
  presignSchema,
  putObjectSchema,
  storageKeySchema,
} from "./schema"

export const storageValidator = {
  validateKey: (data: unknown) => storageKeySchema.safeParse(data),
  validatePut: (data: unknown) => putObjectSchema.safeParse(data),
  validatePresign: (data: unknown) => presignSchema.safeParse(data),
  validateClear: (data: unknown) => clearBucketSchema.safeParse(data),
  validateDeleteBucket: (data: unknown) => deleteBucketSchema.safeParse(data),
}
