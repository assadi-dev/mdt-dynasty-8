import { and, asc, eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import { rolePermissions, roles } from "@/db/schemas"

import type { IRolesReadRepository } from "../entities/repository"

// Les rôles supprimés (suppression douce) ne sont jamais renvoyés.
const notDeleted = isNull(roles.deletedAt)

export const RolesReadRepositoriesImpl: IRolesReadRepository = {
  async findById(id) {
    const [role] = await db
      .select()
      .from(roles)
      .where(and(eq(roles.id, id), notDeleted))
    return role ?? null
  },

  async findByKind(kind) {
    const [role] = await db
      .select()
      .from(roles)
      .where(and(eq(roles.kind, kind), notDeleted))
    return role ?? null
  },

  async findByKindAndName(kind, name) {
    const [role] = await db
      .select()
      .from(roles)
      .where(and(eq(roles.kind, kind), eq(roles.name, name), notDeleted))
    return role ?? null
  },

  async findAll() {
    return db
      .select()
      .from(roles)
      .where(notDeleted)
      .orderBy(asc(roles.level), asc(roles.name), asc(roles.id))
  },

  async findPermissions(roleId) {
    const rows = await db
      .select({ permission: rolePermissions.permission })
      .from(rolePermissions)
      .where(eq(rolePermissions.roleId, roleId))
    return rows.map((row) => row.permission)
  },
}
