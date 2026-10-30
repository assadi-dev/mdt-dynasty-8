import {
  bootstrapAdminSchema,
  changeEmailSchema,
  deleteMyAccountSchema,
  listAccountsSchema,
} from "./schema"

export const accountsValidator = {
  validateBootstrapAdmin: (data: unknown) =>
    bootstrapAdminSchema.safeParse(data),
  validateChangeEmail: (data: unknown) => changeEmailSchema.safeParse(data),
  validateDeleteMyAccount: (data: unknown) =>
    deleteMyAccountSchema.safeParse(data),
  validateList: (data: unknown) => listAccountsSchema.safeParse(data),
}
