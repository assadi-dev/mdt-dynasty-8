import {
  clientDocumentIdSchema,
  createClientDocumentSchema,
  listClientDocumentsSchema,
} from "./schema"

export const clientDocumentsValidator = {
  validateId: (data: unknown) => clientDocumentIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createClientDocumentSchema.safeParse(data),
  validateList: (data: unknown) => listClientDocumentsSchema.safeParse(data),
}
