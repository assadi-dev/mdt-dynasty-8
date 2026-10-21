import type { RolesSqlInfer } from "@/db/schemas"

import type { Role } from "./dto/schema"
import { rolesValidator } from "./dto/validator"
import {
  ALL_PERMISSIONS,
  SYSTEM_ONLY_PERMISSIONS,
  type Permission,
} from "./entities/permissions"
import type { RolesServices } from "./entities/services"
import { RolesReadRepositoriesImpl } from "./repositories/read"
import { RolesWriteRepositoriesImpl } from "./repositories/write"

const DEFAULT_ROLES = {
  admin: { name: "Admin", rank: 1, kind: "system" },
  patron: { name: "Patron", rank: 2, kind: "default" },
} as const

// Ignore les clés stockées qui ne sont plus au catalogue (action retirée du code).
function storedPermissionsFactory(stored: string[]): Permission[] {
  return stored.flatMap((value) => {
    const result = rolesValidator.validatePermission(value)
    return result.success ? [result.data] : []
  })
}

async function roleFactory(row: RolesSqlInfer): Promise<Role> {
  // Le rôle système reçoit tout le catalogue, y compris les actions ajoutées plus tard.
  const permissions =
    row.kind === "system"
      ? [...ALL_PERMISSIONS]
      : storedPermissionsFactory(
          await RolesReadRepositoriesImpl.findPermissions(row.id)
        )
  return {
    id: row.id,
    name: row.name,
    rank: row.rank,
    kind: row.kind,
    permissions,
  }
}

export const RolesServicesImpl: RolesServices = {
  async getById(id) {
    const row = await RolesReadRepositoriesImpl.findById(id)
    if (!row) return null
    return roleFactory(row)
  },

  async list() {
    const rows = await RolesReadRepositoriesImpl.findAll()
    return rows.map(({ id, name, rank, kind }) => ({ id, name, rank, kind }))
  },

  hasPermission(granted, required) {
    return granted.includes(required)
  },

  withImpliedRead(permissions) {
    const withRead = new Set<Permission>(permissions)
    for (const permission of permissions) {
      const read = `${permission.split(":")[0]}:read`
      const result = rolesValidator.validatePermission(read)
      if (result.success) withRead.add(result.data)
    }
    return ALL_PERMISSIONS.filter((permission) => withRead.has(permission))
  },

  canManage(actor, target) {
    if (actor.kind === "system") return target.kind !== "system"
    // Le Patron (rôle par défaut) n'est modifiable que par l'Admin.
    if (target.kind !== "custom") return false
    return target.rank > actor.rank
  },

  canGrant(actor, requested) {
    if (actor.kind === "system") return true
    return requested.every(
      (permission) =>
        actor.permissions.includes(permission) &&
        !SYSTEM_ONLY_PERMISSIONS.includes(permission)
    )
  },

  // Idempotent : crée Admin et Patron s'ils manquent, sans toucher à un rôle existant.
  async seedDefaults() {
    const ensure = async (key: keyof typeof DEFAULT_ROLES) => {
      const definition = DEFAULT_ROLES[key]
      const existing = await RolesReadRepositoriesImpl.findByKind(
        definition.kind
      )
      if (existing) return roleFactory(existing)
      const permissions =
        definition.kind === "system"
          ? []
          : ALL_PERMISSIONS.filter(
              (permission) => !SYSTEM_ONLY_PERMISSIONS.includes(permission)
            )
      return roleFactory(
        await RolesWriteRepositoriesImpl.create(definition, permissions)
      )
    }
    return { admin: await ensure("admin"), patron: await ensure("patron") }
  },
}
