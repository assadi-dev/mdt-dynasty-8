import { bootstrapAdminSchema, changeEmailSchema } from "./schema"

export const accountsValidator = {
  validateBootstrapAdmin: (data: unknown) =>
    bootstrapAdminSchema.safeParse(data),
  validateChangeEmail: (data: unknown) => changeEmailSchema.safeParse(data),
}
