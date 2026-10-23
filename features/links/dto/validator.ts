import {
  createLinkSchema,
  linkIdSchema,
  listLinksSchema,
  updateLinkSchema,
} from "./schema"

export const linksValidator = {
  validateId: (data: unknown) => linkIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createLinkSchema.safeParse(data),
  validateUpdate: (data: unknown) => updateLinkSchema.safeParse(data),
  validateList: (data: unknown) => listLinksSchema.safeParse(data),
}
