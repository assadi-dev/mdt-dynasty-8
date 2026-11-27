import {
  createTransactionSchema,
  deleteManyTransactionsSchema,
  listTransactionsSchema,
  setStatusManyTransactionsSchema,
  transactionClientIdSchema,
  transactionIdSchema,
  updateTransactionSchema,
} from "./schema"

export const transactionsValidator = {
  validateId: (data: unknown) => transactionIdSchema.safeParse(data),
  validateClientId: (data: unknown) =>
    transactionClientIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createTransactionSchema.safeParse(data),
  validateUpdate: (data: unknown) => updateTransactionSchema.safeParse(data),
  validateList: (data: unknown) => listTransactionsSchema.safeParse(data),
  validateDeleteMany: (data: unknown) =>
    deleteManyTransactionsSchema.safeParse(data),
  validateSetStatusMany: (data: unknown) =>
    setStatusManyTransactionsSchema.safeParse(data),
}
