import {
  catalogDecoratorIdSchema,
  createDecoratorSchema,
  decoratorIdSchema,
  deleteManyDecoratorsSchema,
  listCatalogDecoratorsSchema,
  listDecoratorsSchema,
  replaceDecoratorWorksSchema,
  updateDecoratorPhotoSchema,
  updateDecoratorSchema,
} from "./schema"

export const decoratorsValidator = {
  validateId: (data: unknown) => decoratorIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createDecoratorSchema.safeParse(data),
  validateUpdate: (data: unknown) => updateDecoratorSchema.safeParse(data),
  validateUpdatePhoto: (data: unknown) =>
    updateDecoratorPhotoSchema.safeParse(data),
  validateList: (data: unknown) => listDecoratorsSchema.safeParse(data),
  validateReplaceWorks: (data: unknown) =>
    replaceDecoratorWorksSchema.safeParse(data),
  // La liste du catalogue public (`catalogCollections`).
  validateCatalogList: (data: unknown) =>
    listCatalogDecoratorsSchema.safeParse(data),
  // L'identifiant de la fiche publique (`catalogDetail`) : un UUID.
  validateCatalogId: (data: unknown) =>
    catalogDecoratorIdSchema.safeParse(data),
  validateDeleteMany: (data: unknown) =>
    deleteManyDecoratorsSchema.safeParse(data),
}
