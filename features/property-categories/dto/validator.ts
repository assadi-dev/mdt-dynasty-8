import {
  createPropertyCategorySchema,
  deleteManyPropertyCategoriesSchema,
  listPropertyCategoriesSchema,
  propertyCategoryIdSchema,
  propertyCategorySeedFileSchema,
  setVisibilityManyPropertyCategoriesSchema,
  updatePropertyCategorySchema,
} from "./schema"

export const propertyCategoriesValidator = {
  validateId: (data: unknown) => propertyCategoryIdSchema.safeParse(data),
  validateCreate: (data: unknown) =>
    createPropertyCategorySchema.safeParse(data),
  validateUpdate: (data: unknown) =>
    updatePropertyCategorySchema.safeParse(data),
  validateList: (data: unknown) => listPropertyCategoriesSchema.safeParse(data),
  validateDeleteMany: (data: unknown) =>
    deleteManyPropertyCategoriesSchema.safeParse(data),
  validateSetVisibilityMany: (data: unknown) =>
    setVisibilityManyPropertyCategoriesSchema.safeParse(data),
  validateSeedFile: (data: unknown) =>
    propertyCategorySeedFileSchema.safeParse(data),
}
