import {
  createTaxSchema,
  deleteManyTaxesSchema,
  listTaxesSchema,
  taxIdSchema,
  updateTaxSchema,
} from "./schema"

export const taxesValidator = {
  validateId: (data: unknown) => taxIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createTaxSchema.safeParse(data),
  validateUpdate: (data: unknown) => updateTaxSchema.safeParse(data),
  validateList: (data: unknown) => listTaxesSchema.safeParse(data),
  validateDeleteMany: (data: unknown) => deleteManyTaxesSchema.safeParse(data),
}
