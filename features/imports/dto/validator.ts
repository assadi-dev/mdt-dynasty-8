import { importTransactionSchema } from "./schema"

export const importsValidator = {
  validateTransaction: (data: unknown) =>
    importTransactionSchema.safeParse(data),
}
