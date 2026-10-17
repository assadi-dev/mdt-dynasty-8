import {
  clientIdSchema,
  createClientSchema,
  deleteManyClientsSchema,
  listClientsSchema,
  updateClientSchema,
} from "./schema"

export const clientsValidator = {
  validateId: (data: unknown) => clientIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createClientSchema.safeParse(data),
  validateUpdate: (data: unknown) => updateClientSchema.safeParse(data),
  validateList: (data: unknown) => listClientsSchema.safeParse(data),
  validateDeleteMany: (data: unknown) =>
    deleteManyClientsSchema.safeParse(data),
}
