import {
  clearBucketSchema,
  deleteBucketSchema,
  existsManyKeysSchema,
  presignSchema,
  putManySchema,
  putObjectSchema,
  removeManyKeysSchema,
  storageKeySchema,
} from "./schema"

export const storageValidator = {
  validateKey: (data: unknown) => storageKeySchema.safeParse(data),
  validateKeys: (data: unknown) => removeManyKeysSchema.safeParse(data),
  validateExistsKeys: (data: unknown) => existsManyKeysSchema.safeParse(data),
  validatePut: (data: unknown) => putObjectSchema.safeParse(data),
  validatePutMany: (data: unknown) => putManySchema.safeParse(data),
  validatePresign: (data: unknown) => presignSchema.safeParse(data),
  validateClear: (data: unknown) => clearBucketSchema.safeParse(data),
  validateDeleteBucket: (data: unknown) => deleteBucketSchema.safeParse(data),
}
