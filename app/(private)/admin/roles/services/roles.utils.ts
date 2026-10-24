import {
  actionLabel,
  PERMISSION_PAGES,
  PERMISSION_SECTIONS,
  pageLabel,
  permissionsOf,
  resourceOf,
  type PermissionPage,
} from "@/constants/permissions"
import { ROLE } from "@/constants/role"
import type { RoleListItem } from "@/features/roles/dto/schema"
import {
  actionsOf,
  ALL_PERMISSIONS,
  isSystemOnlyPermission,
  isWildcard,
  PERMISSION_KEYS,
  sortPermissions,
  wildcardOf,
  type Permission,
  type Resource,
} from "@/features/roles/entities/permissions"

import type { RoleChange, RoleDraft } from "../types/role"

// ---------------------------------------------------------------------------------------------
// Libellés

// Le rang affiché va de 01 (l'Admin) : le niveau d'un rôle part de 0.
export const toRankNumber = (level: number) =>
  String(level + 1).padStart(2, "0")

export const toRankLabel = (level: number) =>
  `${ROLE.rank} ${toRankNumber(level)}`

export const toMemberCountLabel = (count: number) =>
  count === 0
    ? ROLE.member.none
    : `${count} ${count > 1 ? ROLE.member.many : ROLE.member.one}`

export const toActionCountLabel = (count: number) =>
  `${count} ${count > 1 ? ROLE.action.many : ROLE.action.one}`

// La ligne sous le nom d'un rôle : « Système · 1 membre », « 2 membres · 37 actions ».
export function toRoleMeta(role: RoleListItem) {
  if (role.kind !== "custom") {
    return `${ROLE.kindShort[role.kind]} · ${toMemberCountLabel(role.memberCount).toLowerCase()}`
  }
  return `${toMemberCountLabel(role.memberCount)} · ${toActionCountLabel(countActions(role.permissions))}`
}

// ---------------------------------------------------------------------------------------------
// Actions cochées

// Combien d'actions la liste contient : le contrôle total d'une page (`link:*`) n'est pas une action de
// plus, il résume celles de la page, déjà dans la liste.
export const countActions = (permissions: readonly Permission[]) =>
  permissions.filter((permission) => !isWildcard(permission)).length

// Ajoute `:read` de chaque ressource touchée (cocher une action coche « Voir »), dans l'ordre du
// catalogue. Même règle que `RolesServicesImpl.withImpliedRead`, qui s'applique aussi à l'envoi.
export function withImpliedRead(
  permissions: readonly Permission[]
): Permission[] {
  const wanted = new Set<Permission>(permissions)
  for (const permission of permissions) {
    const read = `${resourceOf(permission)}:read` as Permission
    if (ALL_PERMISSIONS.some((action) => action === read)) wanted.add(read)
  }
  return sortPermissions(wanted)
}

// Un contrôle total ne tient que si toutes les actions de sa page sont cochées : en décocher une le
// retire (les autres restent cochées une à une).
function withoutBrokenWildcards(permissions: readonly Permission[]) {
  return permissions.filter(
    (permission) =>
      !isWildcard(permission) ||
      actionsOf(resourceOf(permission)).every((action) =>
        permissions.includes(action)
      )
  )
}

// « Voir » ne se décoche pas tant qu'une autre action de la même page reste cochée.
export function isRequiredRead(
  current: readonly Permission[],
  permission: Permission
) {
  return (
    permission === `${resourceOf(permission)}:read` &&
    permissionsOf(resourceOf(permission)).some(
      (other) => other !== permission && current.includes(other)
    )
  )
}

// Les actions d'une page couverte par son contrôle total : cochées, mais elles ne se changent pas une
// à une (on décoche le contrôle total d'abord).
export function isImpliedByWildcard(
  current: readonly Permission[],
  permission: Permission
) {
  return (
    !isWildcard(permission) &&
    current.includes(wildcardOf(resourceOf(permission)))
  )
}

// Coche ou décoche une action, ou le contrôle total d'une page. Ce qui n'est pas dans `grantable` ne
// change jamais. Cocher le contrôle total coche toutes les actions de la page ; le décocher les laisse
// cochées, pour qu'on retire ensuite celles qu'on ne veut pas.
export function togglePermission(
  current: readonly Permission[],
  permission: Permission,
  grantable: readonly Permission[]
): Permission[] {
  if (!grantable.includes(permission)) return [...current]
  if (isWildcard(permission)) {
    if (current.includes(permission)) {
      return current.filter((other) => other !== permission)
    }
    return withImpliedRead([
      ...current,
      permission,
      ...actionsOf(resourceOf(permission)),
    ])
  }
  if (isImpliedByWildcard(current, permission)) return [...current]
  if (!current.includes(permission)) {
    return withImpliedRead([...current, permission])
  }
  if (isRequiredRead(current, permission)) return [...current]
  return current.filter((other) => other !== permission)
}

// Coche ou décoche plusieurs actions d'un coup (« Tout cocher », « Effacer la sélection de cette
// page »), celles de `grantable` seulement. Cocher ajoute `:read` ; décocher laisse `:read` à une page
// dont une action hors de portée reste cochée.
export function setPermissions(
  current: readonly Permission[],
  targets: readonly Permission[],
  checked: boolean,
  grantable: readonly Permission[]
): Permission[] {
  const allowed = targets.filter((permission) => grantable.includes(permission))
  if (checked) return withImpliedRead([...current, ...allowed])
  return withImpliedRead(
    withoutBrokenWildcards(
      current.filter((permission) => !allowed.includes(permission))
    )
  )
}

export function setResource(
  current: readonly Permission[],
  resource: Resource,
  checked: boolean,
  grantable: readonly Permission[]
) {
  return setPermissions(current, permissionsOf(resource), checked, grantable)
}

// Combien d'actions de la page sont cochées, sur combien.
export function countResource(
  permissions: readonly Permission[],
  resource: Resource
) {
  const all = permissionsOf(resource)
  return {
    granted: all.filter((permission) => permissions.includes(permission))
      .length,
    total: all.length,
  }
}

// Combien de pages ont au moins une action cochée, sur combien de pages.
export function countPages(permissions: readonly Permission[]) {
  return {
    granted: PERMISSION_PAGES.filter(
      (page) => countResource(permissions, page.resource).granted > 0
    ).length,
    total: PERMISSION_PAGES.length,
  }
}

// Une action réservée au système (et le contrôle total qui l'emporterait) ne se coche dans aucun
// autre rôle.
export const isSystemOnly = isSystemOnlyPermission

// Le nombre d'actions du catalogue : le dénominateur de « 37 / 42 ».
export const TOTAL_PERMISSIONS = ALL_PERMISSIONS.length

// ---------------------------------------------------------------------------------------------
// Récapitulatif

export type SummaryRow = {
  page: PermissionPage
  granted: Permission[]
  total: number
  // Le contrôle total de la page est accordé : une seule pastille le dit, au lieu d'une par action.
  fullControl: boolean
}

export type SummarySection = { label: string; rows: SummaryRow[] }

// Le récapitulatif d'un rôle : par section du menu, par page, les actions cochées.
export function toSummary(
  permissions: readonly Permission[]
): SummarySection[] {
  return PERMISSION_SECTIONS.map((section) => ({
    label: section.label,
    rows: section.pages.map((page) => {
      const all = permissionsOf(page.resource)
      return {
        page,
        granted: all.filter((permission) => permissions.includes(permission)),
        total: all.length,
        fullControl: permissions.includes(wildcardOf(page.resource)),
      }
    }),
  }))
}

// ---------------------------------------------------------------------------------------------
// Brouillon

const sameSet = (a: readonly Permission[], b: readonly Permission[]) =>
  a.length === b.length && a.every((permission) => b.includes(permission))

// Le brouillon sans ce qui revient à l'état enregistré (un nom ou une action remis comme avant) ;
// `undefined` quand plus rien ne change.
export function normalizeDraft(
  role: Pick<RoleListItem, "name" | "permissions">,
  draft: RoleDraft | undefined
): RoleDraft | undefined {
  if (!draft) return undefined
  const name = draft.name?.trim()
  const next: RoleDraft = {
    ...(name !== undefined && name !== role.name && { name }),
    ...(draft.permissions &&
      !sameSet(draft.permissions, role.permissions) && {
        permissions: draft.permissions,
      }),
  }
  return Object.keys(next).length > 0 ? next : undefined
}

// Les différences entre le rôle enregistré et son brouillon : le nom, puis les actions ajoutées et
// retirées, dans l'ordre du catalogue. Le contrôle total d'une page résume les actions qu'il emporte :
// elles ne sont pas détaillées en plus.
export function toChanges(
  role: Pick<RoleListItem, "name" | "permissions">,
  draft: RoleDraft | undefined
): RoleChange[] {
  const normalized = normalizeDraft(role, draft)
  if (!normalized) return []
  const changes: RoleChange[] = []
  if (normalized.name !== undefined) {
    changes.push({ kind: "renamed", name: normalized.name })
  }
  if (normalized.permissions) {
    const kindOf = (permission: Permission) => {
      const before = role.permissions.includes(permission)
      const after = normalized.permissions!.includes(permission)
      if (!before && after) return "added"
      if (before && !after) return "removed"
      return null
    }
    for (const permission of PERMISSION_KEYS) {
      const kind = kindOf(permission)
      if (!kind) continue
      // Cocher le contrôle total coche ses actions : une seule ligne. Le décocher, lui, ne retire
      // rien : une action retirée en même temps reste une modification à part.
      if (
        kind === "added" &&
        !isWildcard(permission) &&
        kindOf(wildcardOf(resourceOf(permission))) === "added"
      ) {
        continue
      }
      changes.push({ kind, permission })
    }
  }
  return changes
}

// Une action différente de l'état enregistré, pour la pastille « non enregistré » de la liste.
export function permissionState(
  saved: readonly Permission[],
  draft: readonly Permission[],
  permission: Permission
): "added" | "removed" | null {
  const before = saved.includes(permission)
  const after = draft.includes(permission)
  if (before === after) return null
  return after ? "added" : "removed"
}

// « Manager · Locations - Ventes › Supprimer retiré » : la première modification, sous le compteur.
export function describeChange(roleName: string, change: RoleChange) {
  if (change.kind === "renamed") {
    return `${roleName} · ${ROLE.publish.renamed} › ${change.name}`
  }
  const verb =
    change.kind === "added" ? ROLE.publish.added : ROLE.publish.removed
  return `${roleName} · ${pageLabel(resourceOf(change.permission))} › ${actionLabel(change.permission)} ${verb}`
}

// ---------------------------------------------------------------------------------------------
// Recherche dans la liste en cascade

export type PickerEntry = {
  permission: Permission
  page: PermissionPage
  section: string
}

// Toutes les actions du catalogue, avec leur page et leur section : de quoi chercher d'une page à
// l'autre (« supprimer » donne tous les `*:delete`).
export const PICKER_ENTRIES: PickerEntry[] = PERMISSION_SECTIONS.flatMap(
  (section) =>
    section.pages.flatMap((page) =>
      permissionsOf(page.resource).map((permission) => ({
        permission,
        page,
        section: section.label,
      }))
    )
)

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

// Chaque mot saisi doit se retrouver dans le libellé de l'action, le nom de la page, la section ou la
// clé (`client:delete`), sans tenir compte de la casse ni des accents.
export function searchEntries(
  query: string,
  entries: readonly PickerEntry[] = PICKER_ENTRIES
) {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  return entries.filter((entry) => {
    const haystack = fold(
      `${actionLabel(entry.permission)} ${entry.page.label} ${entry.section} ${entry.permission}`
    )
    return words.every((word) => haystack.includes(word))
  })
}

// ---------------------------------------------------------------------------------------------
// Fenêtres de création et de suppression

export type Option = { value: string; label: string }

// « Rang 05 — juste sous « Agent immobilier » » : où se placera le nouveau rôle. Seuls les rôles de
// rang égal ou inférieur à celui de l'utilisateur sont proposés (on ne place un rôle que sous le sien).
export function toPositionOptions(
  roles: readonly RoleListItem[],
  actorLevel: number
): Option[] {
  return roles
    .filter((role) => role.level >= actorLevel)
    .map((role) => ({
      value: role.id,
      label: `${toRankLabel(role.level + 1)} — juste sous « ${role.name} »`,
    }))
}

// Les rôles qui peuvent recevoir les membres d'un rôle supprimé : ni lui, ni le rôle système.
export function toHeirOptions(
  roles: readonly RoleListItem[],
  target: Pick<RoleListItem, "id">
): Option[] {
  return roles
    .filter((role) => role.id !== target.id && role.kind !== "system")
    .map((role) => ({
      value: role.id,
      label: `${toRankLabel(role.level)} · ${role.name}`,
    }))
}

// Par défaut les membres passent au rôle juste en dessous, à défaut juste au-dessus.
export function defaultHeirId(
  roles: readonly RoleListItem[],
  target: Pick<RoleListItem, "id" | "level">
) {
  const candidates = roles.filter(
    (role) => role.id !== target.id && role.kind !== "system"
  )
  return (
    candidates.find((role) => role.level > target.level) ?? candidates.at(-1)
  )?.id
}
