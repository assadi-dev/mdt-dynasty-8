import { permissionSchema } from "./schema"

export const rolesValidator = {
  validatePermission: (data: unknown) => permissionSchema.safeParse(data),
}
