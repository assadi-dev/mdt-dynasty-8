import {
  catalogPropertyIdSchema,
  createPropertySchema,
  deleteManyPropertiesSchema,
  listCatalogPropertiesSchema,
  listPropertiesSchema,
  propertyDataSchema,
  propertyIdSchema,
  setAvailableManyPropertiesSchema,
  setOnlineManyPropertiesSchema,
  updatePropertySchema,
} from "./schema"

export const propertiesValidator = {
  validateId: (data: unknown) => propertyIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createPropertySchema.safeParse(data),
  validateUpdate: (data: unknown) => updatePropertySchema.safeParse(data),
  // Le bien entier, hors photos : la modification partielle appliquée, revérifiée.
  validateData: (data: unknown) => propertyDataSchema.safeParse(data),
  validateList: (data: unknown) => listPropertiesSchema.safeParse(data),
  // La liste du catalogue public (`catalogCollections`).
  validateCatalogList: (data: unknown) =>
    listCatalogPropertiesSchema.safeParse(data),
  // L'identifiant de la fiche publique (`catalogDetail`) : un UUID.
  validateCatalogId: (data: unknown) => catalogPropertyIdSchema.safeParse(data),
  validateDeleteMany: (data: unknown) =>
    deleteManyPropertiesSchema.safeParse(data),
  validateSetAvailableMany: (data: unknown) =>
    setAvailableManyPropertiesSchema.safeParse(data),
  validateSetOnlineMany: (data: unknown) =>
    setOnlineManyPropertiesSchema.safeParse(data),
}
