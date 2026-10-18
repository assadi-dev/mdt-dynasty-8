import {
  createTransactionTypeSchema,
  deleteManyTransactionTypesSchema,
  listTransactionTypesSchema,
  transactionTypeIdSchema,
  updateTransactionTypeSchema,
} from "./schema"

export const transactionTypesValidator = {
  validateId: (data: unknown) => transactionTypeIdSchema.safeParse(data),
  validateCreate: (data: unknown) =>
    createTransactionTypeSchema.safeParse(data),
  validateUpdate: (data: unknown) =>
    updateTransactionTypeSchema.safeParse(data),
  validateList: (data: unknown) => listTransactionTypesSchema.safeParse(data),
  validateDeleteMany: (data: unknown) =>
    deleteManyTransactionTypesSchema.safeParse(data),
}
