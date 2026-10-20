import {
  attachPropertyPhotosSchema,
  propertyPhotoIdSchema,
  reorderPropertyPhotosSchema,
  replacePropertyPhotosSchema,
} from "./schema"

export const propertyPhotosValidator = {
  validateId: (data: unknown) => propertyPhotoIdSchema.safeParse(data),
  validateAttach: (data: unknown) => attachPropertyPhotosSchema.safeParse(data),
  validateReplace: (data: unknown) =>
    replacePropertyPhotosSchema.safeParse(data),
  validateReorder: (data: unknown) =>
    reorderPropertyPhotosSchema.safeParse(data),
}
