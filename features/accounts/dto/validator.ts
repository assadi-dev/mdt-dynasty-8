import { bootstrapAdminSchema } from "./schema"

export const accountsValidator = {
  validateBootstrapAdmin: (data: unknown) =>
    bootstrapAdminSchema.safeParse(data),
}
