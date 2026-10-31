import {
  createSaleLocationSchema,
  deleteManySaleLocationsSchema,
  listSaleLocationsSchema,
  saleLocationClientIdSchema,
  saleLocationIdSchema,
  updateSaleLocationSchema,
} from "./schema"

export const saleLocationsValidator = {
  validateId: (data: unknown) => saleLocationIdSchema.safeParse(data),
  validateClientId: (data: unknown) =>
    saleLocationClientIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createSaleLocationSchema.safeParse(data),
  validateUpdate: (data: unknown) => updateSaleLocationSchema.safeParse(data),
  validateList: (data: unknown) => listSaleLocationsSchema.safeParse(data),
  validateDeleteMany: (data: unknown) =>
    deleteManySaleLocationsSchema.safeParse(data),
}
