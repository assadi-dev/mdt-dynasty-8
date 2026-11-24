import { clearDatabaseSchema } from "./schema"

export const databaseValidator = {
  validateClear: (data: unknown) => clearDatabaseSchema.safeParse(data),
}
