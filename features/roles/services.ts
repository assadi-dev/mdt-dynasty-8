import { DEFAULT_ROLES, type DefaultRoleKey } from "@/core/roles"
import type { RolesSqlInfer } from "@/db/schemas"

import type { Role } from "./dto/schema"
import { rolesValidator } from "./dto/validator"
import {
  actionsIn,
  ALL_PERMISSIONS,
  collapsePermissions,
  expandPermissions,
  isSystemOnlyPermission,
  PERMISSION_KEYS,
  resourceOf,
  sortPermissions,
  SYSTEM_ONLY_PERMISSIONS,
  type ActionPermission,
  type Permission,
} from "./entities/permissions"
import type { RolesServices } from "./entities/services"
import { RolesReadRepositoriesImpl } from "./repositories/read"
import { RolesWriteRepositoriesImpl } from "./repositories/write"

// Les permissions de départ des rôles du seed. L'Admin n'en a aucune en base : il reçoit tout le
// catalogue par construction (`roleFactory`). L'Employé ne fait que consulter, sauf ses liens
// personnels, qu'il gère lui-même (décidé le 23/10/2026 ; publier reste à la direction).
const DEFAULT_ROLE_PERMISSIONS: Record<DefaultRoleKey, readonly Permission[]> =
  {
    admin: [],
    patron: ALL_PERMISSIONS.filter(
      (permission) => !SYSTEM_ONLY_PERMISSIONS.includes(permission)
    ),
    employee: [
      "dashboard:read",
      "client:read",
      "property:read",
      "link:read",
      "link:create",
      "link:update",
      "link:delete",
    ],
  }

// Ignore les clés stockées qui ne sont plus au catalogue (action retirée du code).
function storedPermissionsFactory(stored: string[]): Permission[] {
  return expandPermissions(
    stored.flatMap((value) => {
      const result = rolesValidator.validatePermission(value)
      return result.success ? [result.data] : []
    })
  )
}

async function roleFactory(row: RolesSqlInfer): Promise<Role> {
  // Le rôle système reçoit tout le catalogue, y compris les actions ajoutées plus tard.
  const permissions =
    row.kind === "system"
      ? [...PERMISSION_KEYS]
      : storedPermissionsFactory(
          await RolesReadRepositoriesImpl.findPermissions(row.id)
        )
  return {
    id: row.id,
    name: row.name,
    level: row.level,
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
    return Promise.all(rows.map(roleFactory))
  },

  hasPermission(granted, required) {
    return granted.includes(required)
  },

  withImpliedRead(permissions) {
    const withRead = new Set<Permission>(permissions)
    for (const permission of permissions) {
      const read = `${resourceOf(permission)}:read`
      const result = rolesValidator.validatePermission(read)
      if (result.success) withRead.add(result.data)
    }
    return sortPermissions(withRead)
  },

  canManage(actor, target) {
    if (actor.kind === "system") return target.kind !== "system"
    // Le Patron (rôle par défaut) n'est modifiable que par l'Admin.
    if (target.kind !== "custom") return false
    return target.level > actor.level
  },

  canGrant(actor, requested) {
    if (actor.kind === "system") return true
    // Un contrôle total demandé se juge sur chacune de ses actions.
    return actionsIn(requested).every(
      (action) =>
        actor.permissions.includes(action) &&
        !SYSTEM_ONLY_PERMISSIONS.includes(action)
    )
  },

  // Idempotent : crée Admin, Patron et Employé s'ils manquent, sans toucher à un rôle existant.
  // Le rôle système est unique : on le retrouve par son `kind`. Les rôles par défaut sont plusieurs
  // à partager `default` : on les retrouve par leur nom. Un à un, dans l'ordre des rangs.
  async seedDefaults() {
    const ensure = async (key: DefaultRoleKey) => {
      const definition = DEFAULT_ROLES[key]
      const existing =
        definition.kind === "system"
          ? await RolesReadRepositoriesImpl.findByKind(definition.kind)
          : await RolesReadRepositoriesImpl.findByKindAndName(
              definition.kind,
              definition.name
            )
      if (existing) return roleFactory(existing)
      return roleFactory(
        await RolesWriteRepositoriesImpl.create(definition, [
          ...DEFAULT_ROLE_PERMISSIONS[key],
        ])
      )
    }
    return {
      admin: await ensure("admin"),
      patron: await ensure("patron"),
      employee: await ensure("employee"),
    }
  },
}
