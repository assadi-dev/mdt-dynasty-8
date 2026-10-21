import type { Role, RoleSummary } from "../dto/schema"
import type { Permission } from "./permissions"

export type RoleRef = Pick<Role, "rank" | "kind">

export type RolesServices = {
  getById(id: string): Promise<Role | null>
  // Tous les rôles, sans leurs permissions, du plus haut rang au plus bas. Aucune permission
  // vérifiée : c'est l'appelant qui contrôle les droits (cf. `EmployeesServicesImpl.grades`).
  list(): Promise<RoleSummary[]>
  hasPermission(granted: readonly Permission[], required: Permission): boolean
  withImpliedRead(permissions: readonly Permission[]): Permission[]
  canManage(actor: RoleRef, target: RoleRef): boolean
  canGrant(
    actor: RoleRef & { permissions: readonly Permission[] },
    requested: readonly Permission[]
  ): boolean
  seedDefaults(): Promise<{ admin: Role; patron: Role }>
}
