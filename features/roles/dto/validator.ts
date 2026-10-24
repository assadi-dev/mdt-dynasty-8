import {
  createRoleSchema,
  deleteRoleSchema,
  permissionSchema,
  roleIdSchema,
  updateRoleSchema,
} from "./schema"

export const rolesValidator = {
  validatePermission: (data: unknown) => permissionSchema.safeParse(data),
  validateId: (data: unknown) => roleIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createRoleSchema.safeParse(data),
  validateUpdate: (data: unknown) => updateRoleSchema.safeParse(data),
  validateDelete: (data: unknown) => deleteRoleSchema.safeParse(data),
}
