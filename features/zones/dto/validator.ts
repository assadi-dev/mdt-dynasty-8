import {
  createZoneSchema,
  deleteManyZonesSchema,
  listZonesSchema,
  updateZoneSchema,
  zoneIdSchema,
  zoneSeedFileSchema,
} from "./schema"

export const zonesValidator = {
  validateId: (data: unknown) => zoneIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createZoneSchema.safeParse(data),
  validateUpdate: (data: unknown) => updateZoneSchema.safeParse(data),
  validateList: (data: unknown) => listZonesSchema.safeParse(data),
  validateDeleteMany: (data: unknown) => deleteManyZonesSchema.safeParse(data),
  validateSeedFile: (data: unknown) => zoneSeedFileSchema.safeParse(data),
}
