import type { z } from "zod"

import {
  BadRequest,
  Conflict,
  Forbidden,
  NotFound,
} from "@/core/http/http-errors"
import { DEFAULT_ROLES, type DefaultRoleKey } from "@/core/roles"
import type { RolesSqlInfer } from "@/db/schemas"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { auditSafely } from "@/lib/audit-safely"
import { ValidationError } from "@/lib/errors"

import type { Role, RoleListItem } from "./dto/schema"
import { rolesValidator } from "./dto/validator"
import {
  actionsIn,
  ALL_PERMISSIONS,
  collapsePermissions,
  expandPermissions,
  isOptInPermission,
  isSystemOnlyPermission,
  PERMISSION_KEYS,
  RENAMED_RESOURCES,
  resourceOf,
  sortPermissions,
  SYSTEM_ONLY_PERMISSIONS,
  WILDCARD_PERMISSIONS,
  wildcardOf,
  type ActionPermission,
  type Permission,
} from "./entities/permissions"
import type { DefaultRoleCompletion, RolesServices } from "./entities/services"
import { RolesReadRepositoriesImpl } from "./repositories/read"
import { RolesWriteRepositoriesImpl } from "./repositories/write"

// Les permissions de départ des rôles du seed. L'Admin n'en a aucune en base : il reçoit tout le
// catalogue par construction (`roleFactory`). L'Employé ne fait que consulter, sauf ses liens
// personnels, qu'il gère lui-même (décidé le 23/10/2026 ; publier reste à la direction). Le Manageur
// démarre avec les mêmes droits (décidé le 23/10/2026) ; l'Admin les fera diverger depuis la page Rôles.
const ENTRY_GRADE_PERMISSIONS: readonly ActionPermission[] = [
  "dashboard:read",
  "client:read",
  "property:read",
  // Voir sa propre trace (« Mes activités ») : ce n'est pas un privilège, tout grade par défaut l'a. `audit-log:read-all` (tout le journal)
  // reste au Patron et au système.
  "audit-log:read",
  "link:read",
  "link:create",
  "link:update",
  "link:delete",
]

// Ce qu'un rôle par défaut ne reçoit pas de lui-même : une action réservée au système, ou sur option (vider la base : un administrateur
// l'accorde expressément). Leur contrôle total non plus : il les emporterait.
const withheldByDefault = (permission: Permission) =>
  isSystemOnlyPermission(permission) || isOptInPermission(permission)

// Le Patron a le **contrôle total** (`resource:*`) de chaque ressource du catalogue : une action qu'une feature
// ajoutera plus tard lui est accordée sans nouvelle ligne en base (« Locations - Ventes » : `transaction:*`). Seule
// exception, ce que le système se réserve ou n'accorde que sur option : `role:*` emporterait `role:delete`, le Patron n'a donc
// que les autres actions de `role` (lire, créer, modifier), une à une ; `database:*` n'est pas à lui.
function patronPermissionsFactory(): Permission[] {
  return collapsePermissions([
    ...WILDCARD_PERMISSIONS.filter((wildcard) => !withheldByDefault(wildcard)),
    ...ALL_PERMISSIONS.filter(
      (action) =>
        !withheldByDefault(action) &&
        withheldByDefault(wildcardOf(resourceOf(action)))
    ),
  ])
}

const DEFAULT_ROLE_PERMISSIONS: Record<DefaultRoleKey, readonly Permission[]> =
  {
    admin: [],
    patron: patronPermissionsFactory(),
    manager: ENTRY_GRADE_PERMISSIONS,
    employee: ENTRY_GRADE_PERMISSIONS,
  }

// Les permissions de départ d'un rôle sur les ressources où il n'a encore aucune ligne. Une ressource déjà
// présente, même partiellement (une action retirée par l'Admin), est laissée telle quelle : le seed complète, il
// ne redéfinit pas ce que l'Admin a réglé depuis la page Rôles.
function missingDefaultPermissionsFactory(
  defaults: readonly Permission[],
  stored: readonly string[]
): Permission[] {
  const held = new Set(stored.map((permission) => permission.split(":")[0]))
  return defaults.filter((permission) => !held.has(resourceOf(permission)))
}

const ROLE_NOT_FOUND = "Rôle introuvable."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// Ignore les clés stockées qui ne sont plus au catalogue (action retirée du code) et déplie les
// contrôles totaux (`link:*` donne toutes les actions de `link`, y compris celles ajoutées depuis).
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

function listItemFactory(
  actor: Role,
  role: Role,
  memberCount: number
): RoleListItem {
  return {
    ...role,
    memberCount,
    editable: RolesServicesImpl.canManage(actor, role),
  }
}

// Le rôle de l'utilisateur connecté. `requirePermission` a déjà refusé un compte sans rôle : le
// test ne sert qu'à typer.
//
// `accounts` importe déjà ce fichier (rôle de la session, droits) : l'importer à son tour en tête
// de fichier ferait un cycle de modules, qui détraque aussi les doublures des tests. Il se charge
// donc à l'appel.
async function requireActor(
  permission: Permission
): Promise<{ role: Role; authorId: string | null }> {
  const { AccountsServicesImpl } = await import("@/features/accounts/services")
  const { role, employeeId } =
    await AccountsServicesImpl.requirePermission(permission)
  if (!role) throw new Forbidden(`Permission manquante : ${permission}.`)
  // L'auteur du journal est la fiche de l'employé qui agit (`null` pour un compte sans fiche).
  return { role, authorId: employeeId }
}

async function requireActorRole(permission: Permission): Promise<Role> {
  return (await requireActor(permission)).role
}

async function requireRole(id: string): Promise<Role> {
  const role = await RolesServicesImpl.getById(
    unwrap(rolesValidator.validateId(id))
  )
  if (!role) throw new NotFound(ROLE_NOT_FOUND)
  return role
}

async function assertNameAvailable(name: string, exceptId?: string) {
  const clash = await RolesReadRepositoriesImpl.findByName(name)
  if (clash && clash.id !== exceptId) {
    throw new Conflict("Un rôle porte déjà ce nom.")
  }
}

// Les actions réservées au système (`role:delete`, donc aussi `role:*`) ne se rangent dans aucun autre
// rôle, l'Admin compris : c'est ce qui garantit que seul le rôle système supprime un rôle.
function assertNoSystemOnly(permissions: readonly Permission[]) {
  if (permissions.some(isSystemOnlyPermission)) {
    throw new Forbidden("Cette action est réservée au rôle Admin.")
  }
}

function assertCanGrant(actor: Role, permissions: readonly Permission[]) {
  if (!RolesServicesImpl.canGrant(actor, permissions)) {
    throw new Forbidden(
      "Vous ne pouvez accorder ou retirer que des actions que vous possédez."
    )
  }
}

// ---- Journal d'audit des rôles (`decisions/historique-des-actions.md`, catégorie « équipe ») -------------------------------

// Un rôle tel que le journal le compare : son nom, son rang (celui de la page : le niveau de la base, de 0, plus un) et ses permissions
// **comme on les stocke** (`collapsePermissions` : un contrôle total est un seul élément, ses actions ne s'y ajoutent pas). Chaque
// permission est un élément `{ id, name }` portant sa clé ; la vue du journal en écrit le libellé à la lecture.
function auditSourceFactory(role: Role) {
  return {
    name: role.name,
    rank: role.level + 1,
    permissions: collapsePermissions(role.permissions).map((permission) => ({
      id: permission,
      name: permission,
    })),
  }
}

// L'événement du journal d'un rôle : son nom figé, et l'ancien nom (en cas de renommage) cherchable.
function roleEventFactory(
  authorId: string | null,
  action: "role.created" | "role.updated" | "role.deleted",
  role: Pick<Role, "id" | "name">,
  data: NonNullable<RecordAuditDto["data"]>,
  formerName?: string
): RecordAuditDto {
  return {
    authorId,
    action,
    targetId: role.id,
    targetLabel: role.name,
    searchTerms: formerName && formerName !== role.name ? [formerName] : [],
    data,
  }
}

// Écrit la ligne préparée par `prepare` (`null` : rien à écrire). Préparer ne fait jamais échouer l'action, le rôle est déjà écrit
// (`auditSafely`) ; `record` ne lève jamais non plus (cf. `audit/services.ts`).
async function recordAudit(prepare: () => RecordAuditDto | null) {
  const event = await auditSafely(prepare)
  if (event) await AuditServicesImpl.record(event)
}

// Les actions ajoutées ou retirées entre deux listes (contrôles totaux dépliés : seuls les droits
// réels comptent, pas la façon de les écrire).
function changedPermissions(
  before: readonly Permission[],
  after: readonly Permission[]
) {
  const [kept, next] = [actionsIn(before), actionsIn(after)]
  return ALL_PERMISSIONS.filter(
    (permission) => kept.includes(permission) !== next.includes(permission)
  )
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

  async collections() {
    const actor = await requireActorRole("role:read")
    const [roles, counts] = await Promise.all([
      RolesServicesImpl.list(),
      RolesReadRepositoriesImpl.countMembersByRole(),
    ])
    return roles.map((role) =>
      listItemFactory(actor, role, counts[role.id] ?? 0)
    )
  },

  async members(id) {
    await requireActorRole("role:read")
    const role = await requireRole(id)
    return RolesReadRepositoriesImpl.findMembers(role.id)
  },

  async create(dto) {
    const { role: actor, authorId } = await requireActor("role:create")
    const data = unwrap(rolesValidator.validateCreate(dto))
    const after = await requireRole(data.afterRoleId)
    // Un rôle se place sous le sien (ou juste sous lui), jamais au-dessus. L'Admin, au rang 0,
    // peut se placer n'importe où.
    if (after.level < actor.level) {
      throw new Forbidden("Un rôle ne peut être placé que sous le vôtre.")
    }
    await assertNameAvailable(data.name)

    let permissions: Permission[] = []
    let copiedFrom: Role | null = null
    if (data.copyFromRoleId) {
      const source = await requireRole(data.copyFromRoleId)
      copiedFrom = source
      // Copier l'Admin ne rapporte pas ses actions réservées ni celles qui ne s'accordent que sur option (vider la base), ni des
      // contrôles totaux qu'il n'a que par construction : sa copie reçoit ses actions une à une.
      permissions = (
        source.kind === "system"
          ? actionsIn(source.permissions)
          : source.permissions
      ).filter((permission) => !withheldByDefault(permission))
      assertCanGrant(actor, permissions)
    }

    const row = await RolesWriteRepositoriesImpl.createAtLevel(
      { name: data.name, level: after.level + 1 },
      collapsePermissions(RolesServicesImpl.withImpliedRead(permissions))
    )
    const created = await roleFactory(row)
    await recordAudit(() =>
      roleEventFactory(authorId, "role.created", created, {
        input: AuditServicesImpl.values("role", auditSourceFactory(created)),
        ...(copiedFrom && { context: { copiedFrom: copiedFrom.name } }),
      })
    )
    return listItemFactory(actor, created, 0)
  },

  async update(id, dto) {
    const { role: actor, authorId } = await requireActor("role:update")
    const roleId = unwrap(rolesValidator.validateId(id))
    const data = unwrap(rolesValidator.validateUpdate(dto))
    const current = await requireRole(roleId)
    if (!RolesServicesImpl.canManage(actor, current)) {
      throw new Forbidden("Vous ne pouvez pas modifier ce rôle.")
    }

    const renamed = data.name !== undefined && data.name !== current.name
    if (renamed) {
      // Le seed retrouve les rôles par défaut par leur nom : les renommer les ferait recréer.
      if (current.kind !== "custom") {
        throw new Conflict(
          "Le nom d'un rôle par défaut ne peut pas être modifié."
        )
      }
      await assertNameAvailable(data.name!, current.id)
    }

    const permissions = data.permissions
      ? RolesServicesImpl.withImpliedRead(data.permissions)
      : undefined
    if (permissions) {
      assertNoSystemOnly(permissions)
      assertCanGrant(
        actor,
        changedPermissions(current.permissions, permissions)
      )
    }

    const row = await RolesWriteRepositoriesImpl.update(
      current.id,
      renamed ? { name: data.name } : {},
      permissions && collapsePermissions(permissions)
    )
    if (!row) throw new NotFound(ROLE_NOT_FOUND)
    const updated = await roleFactory(row)
    // Ce qui a changé entre le rôle lu avant l'écriture et le rôle relu : le nom, les permissions ajoutées et retirées. Rien quand
    // rien ne change (renvoyer la même liste, un nom identique).
    await recordAudit(() => {
      const changes = AuditServicesImpl.changes(
        "role",
        auditSourceFactory(current),
        auditSourceFactory(updated)
      )
      return changes.length === 0
        ? null
        : roleEventFactory(
            authorId,
            "role.updated",
            updated,
            { changes },
            current.name
          )
    })
    const counts = await RolesReadRepositoriesImpl.countMembersByRole()
    return listItemFactory(actor, updated, counts[row.id] ?? 0)
  },

  async delete(id, dto = {}) {
    const { role: actor, authorId } = await requireActor("role:delete")
    const roleId = unwrap(rolesValidator.validateId(id))
    const { reassignToId } = unwrap(rolesValidator.validateDelete(dto))
    const target = await requireRole(roleId)
    if (!RolesServicesImpl.canManage(actor, target)) {
      throw new Forbidden("Vous ne pouvez pas supprimer ce rôle.")
    }

    const counts = await RolesReadRepositoriesImpl.countMembersByRole()
    const memberCount = counts[target.id] ?? 0
    if (memberCount > 0 && !reassignToId) {
      throw new BadRequest(
        "Choisissez le rôle que recevront les membres avant de supprimer celui-ci."
      )
    }
    let heir: Role | null = null
    if (reassignToId) {
      if (reassignToId === target.id) {
        throw new BadRequest(
          "Les membres ne peuvent pas rester dans le rôle supprimé."
        )
      }
      heir = await requireRole(reassignToId)
      if (heir.kind === "system") {
        throw new BadRequest("Un compte ne se réaffecte pas au rôle Admin.")
      }
    }

    if (!(await RolesWriteRepositoriesImpl.remove(target.id, reassignToId))) {
      throw new NotFound(ROLE_NOT_FOUND)
    }
    // L'instantané du rôle supprimé, le nombre de membres touchés et le rôle qui les reprend.
    await recordAudit(() =>
      roleEventFactory(authorId, "role.deleted", target, {
        snapshot: AuditServicesImpl.values("role", auditSourceFactory(target)),
        context: {
          memberCount,
          ...(heir && { reassignedTo: heir.name }),
        },
      })
    )
  },

  // Idempotent : crée Admin, Patron, Manageur et Employé s'ils manquent, sans toucher à un rôle existant.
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
      manager: await ensure("manager"),
      employee: await ensure("employee"),
    }
  },

  async completeDefaultPermissions() {
    const completions: DefaultRoleCompletion[] = []
    const keys = (Object.keys(DEFAULT_ROLES) as DefaultRoleKey[]).filter(
      // L'Admin n'a aucune ligne en base : il reçoit tout le catalogue par construction.
      (key) => DEFAULT_ROLES[key].kind !== "system"
    )
    for (const key of keys) {
      const definition = DEFAULT_ROLES[key]
      const role = await RolesReadRepositoriesImpl.findByKindAndName(
        definition.kind,
        definition.name
      )
      if (!role) continue
      const added = missingDefaultPermissionsFactory(
        DEFAULT_ROLE_PERMISSIONS[key],
        await RolesReadRepositoriesImpl.findPermissions(role.id)
      )
      if (added.length > 0) {
        await RolesWriteRepositoriesImpl.addPermissions(role.id, added)
      }
      completions.push({ name: role.name, added })
    }
    return completions
  },

  async renameLegacyPermissions() {
    let renamed = 0
    for (const [from, to] of Object.entries(RENAMED_RESOURCES)) {
      renamed += await RolesWriteRepositoriesImpl.renameResource(from, to)
    }
    return renamed
  },
}
