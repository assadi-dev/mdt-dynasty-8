import type { Role } from "../dto/schema"
import type { Permission } from "./permissions"

export type RoleRef = Pick<Role, "rank" | "kind">

export type RolesServices = {
  getById(id: string): Promise<Role | null>
  hasPermission(granted: readonly Permission[], required: Permission): boolean
  withImpliedRead(permissions: readonly Permission[]): Permission[]
  canManage(actor: RoleRef, target: RoleRef): boolean
  canGrant(
    actor: RoleRef & { permissions: readonly Permission[] },
    requested: readonly Permission[]
  ): boolean
  seedDefaults(): Promise<{ admin: Role; patron: Role }>
}
