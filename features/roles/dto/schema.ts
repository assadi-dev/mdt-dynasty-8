import { z } from "zod"

import { ALL_PERMISSIONS } from "../entities/permissions"

export const permissionSchema = z.enum(ALL_PERMISSIONS)

export const RoleSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  rank: z.number().int().positive(),
  kind: z.enum(["system", "default", "custom"]),
  permissions: z.array(permissionSchema),
})

export type Role = z.infer<typeof RoleSchema>

export const permissionsSchema = z.array(z.string())

export type PermissionsDto = z.infer<typeof permissionsSchema>
