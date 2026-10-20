import {
  createMediaSchema,
  deleteManyMediasByKeysSchema,
  deleteManyMediasSchema,
  mediaIdSchema,
  mediaKeySchema,
} from "./schema"

export const mediasValidator = {
  validateId: (data: unknown) => mediaIdSchema.safeParse(data),
  validateKey: (data: unknown) => mediaKeySchema.safeParse(data),
  validateCreate: (data: unknown) => createMediaSchema.safeParse(data),
  validateDeleteMany: (data: unknown) => deleteManyMediasSchema.safeParse(data),
  validateDeleteManyByKeys: (data: unknown) =>
    deleteManyMediasByKeysSchema.safeParse(data),
}
