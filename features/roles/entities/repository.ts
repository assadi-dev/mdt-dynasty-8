import type {
  RolePermissionsSqlInfer,
  RolesSqlInfer,
  RolesSqlInsert,
} from "@/db/schemas"

export interface IRolesReadRepository {
  findById(id: string): Promise<RolesSqlInfer | null>
  findByKind(kind: RolesSqlInfer["kind"]): Promise<RolesSqlInfer | null>
  findByKindAndName(
    kind: RolesSqlInfer["kind"],
    name: string
  ): Promise<RolesSqlInfer | null>
  // Tous les rôles, du plus haut rang (1) au plus bas, puis par nom.
  findAll(): Promise<RolesSqlInfer[]>
  findPermissions(
    roleId: string
  ): Promise<RolePermissionsSqlInfer["permission"][]>
}

export interface IRolesWriteRepository {
  create(
    data: RolesSqlInsert,
    permissions: RolePermissionsSqlInfer["permission"][]
  ): Promise<RolesSqlInfer>
}
