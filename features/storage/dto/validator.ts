import {
  clearBucketSchema,
  deleteBucketSchema,
  existsManyKeysSchema,
  presignSchema,
  putManySchema,
  putObjectSchema,
  readObjectSchema,
  removeManyKeysSchema,
  storageKeySchema,
  storageRangeSchema,
} from "./schema"

export const storageValidator = {
  validateKey: (data: unknown) => storageKeySchema.safeParse(data),
  validateKeys: (data: unknown) => removeManyKeysSchema.safeParse(data),
  validateExistsKeys: (data: unknown) => existsManyKeysSchema.safeParse(data),
  validatePut: (data: unknown) => putObjectSchema.safeParse(data),
  validatePutMany: (data: unknown) => putManySchema.safeParse(data),
  validatePresign: (data: unknown) => presignSchema.safeParse(data),
  validateRead: (data: unknown) => readObjectSchema.safeParse(data),
  validateRange: (data: unknown) => storageRangeSchema.safeParse(data),
  validateClear: (data: unknown) => clearBucketSchema.safeParse(data),
  validateDeleteBucket: (data: unknown) => deleteBucketSchema.safeParse(data),
}
