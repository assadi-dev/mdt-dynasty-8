import { db } from "@/db"
import { rolePermissions, roles } from "@/db/schemas"

import type { IRolesWriteRepository } from "../entities/repository"

export const RolesWriteRepositoriesImpl: IRolesWriteRepository = {
  async create(data, permissions) {
    return db.transaction(async (tx) => {
      const [role] = await tx.insert(roles).values(data).returning()
      if (permissions.length > 0) {
        await tx
          .insert(rolePermissions)
          .values(
            permissions.map((permission) => ({ roleId: role.id, permission }))
          )
      }
      return role
    })
  },
}
