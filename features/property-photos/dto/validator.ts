import {
  attachPropertyPhotosSchema,
  propertyPhotoIdSchema,
  reorderPropertyPhotosSchema,
} from "./schema"

export const propertyPhotosValidator = {
  validateId: (data: unknown) => propertyPhotoIdSchema.safeParse(data),
  validateAttach: (data: unknown) => attachPropertyPhotosSchema.safeParse(data),
  validateReorder: (data: unknown) =>
    reorderPropertyPhotosSchema.safeParse(data),
}
