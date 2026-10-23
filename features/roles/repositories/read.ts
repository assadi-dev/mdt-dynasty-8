import { and, asc, count, eq, isNull, sql } from "drizzle-orm"

import { db } from "@/db"
import { employees, rolePermissions, roles, user } from "@/db/schemas"

import type { IRolesReadRepository } from "../entities/repository"

// Les rôles supprimés (suppression douce) ne sont jamais renvoyés.
const notDeleted = isNull(roles.deletedAt)

// Un membre : une fiche non supprimée dont le compte, non archivé, porte le rôle.
const isMember = and(isNull(employees.deletedAt), isNull(user.archivedAt))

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

  async findByName(name) {
    const [role] = await db
      .select()
      .from(roles)
      .where(and(sql`lower(${roles.name}) = lower(${name})`, notDeleted))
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

  async countMembersByRole() {
    const rows = await db
      .select({ roleId: user.roleId, total: count() })
      .from(employees)
      .innerJoin(user, eq(employees.userId, user.id))
      .where(isMember)
      .groupBy(user.roleId)
    return Object.fromEntries(
      rows.flatMap((row) => (row.roleId ? [[row.roleId, row.total]] : []))
    )
  },

  async findMembers(roleId) {
    return db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
      })
      .from(employees)
      .innerJoin(user, eq(employees.userId, user.id))
      .where(and(eq(user.roleId, roleId), isMember))
      .orderBy(
        asc(employees.lastName),
        asc(employees.firstName),
        asc(employees.id)
      )
  },
}
