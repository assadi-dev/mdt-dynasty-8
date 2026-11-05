import {
  createPropertyTypeSchema,
  deleteManyPropertyTypesSchema,
  listPropertyTypesSchema,
  propertyTypeIdSchema,
  setVisibilityManyPropertyTypesSchema,
  updatePropertyTypeSchema,
} from "./schema"

export const propertyTypesValidator = {
  validateId: (data: unknown) => propertyTypeIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createPropertyTypeSchema.safeParse(data),
  validateUpdate: (data: unknown) => updatePropertyTypeSchema.safeParse(data),
  validateList: (data: unknown) => listPropertyTypesSchema.safeParse(data),
  validateDeleteMany: (data: unknown) =>
    deleteManyPropertyTypesSchema.safeParse(data),
  validateSetVisibilityMany: (data: unknown) =>
    setVisibilityManyPropertyTypesSchema.safeParse(data),
}
