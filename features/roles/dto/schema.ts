import { z } from "zod"

import { ALL_PERMISSIONS } from "../entities/permissions"

export const permissionSchema = z.enum(ALL_PERMISSIONS)

export const RoleSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  // 0 = le niveau le plus haut (Admin).
  level: z.number().int().nonnegative(),
  kind: z.enum(["system", "default", "custom"]),
  permissions: z.array(permissionSchema),
})

export type Role = z.infer<typeof RoleSchema>

// Un rôle sans ses permissions : ce qu'une liste ou un choix de grade affiche.
export const RoleSummarySchema = RoleSchema.pick({
  id: true,
  name: true,
  level: true,
  kind: true,
})

export type RoleSummary = z.infer<typeof RoleSummarySchema>

export const permissionsSchema = z.array(z.string())

export type PermissionsDto = z.infer<typeof permissionsSchema>
