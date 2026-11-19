import { importPropertySchema, importTransactionSchema } from "./schema"

export const importsValidator = {
  validateTransaction: (data: unknown) =>
    importTransactionSchema.safeParse(data),
  validateProperty: (data: unknown) => importPropertySchema.safeParse(data),
}
