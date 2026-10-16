import type {
  RolePermissionsSqlInfer,
  RolesSqlInfer,
  RolesSqlInsert,
} from "@/db/schemas"

export interface IRolesReadRepository {
  findById(id: string): Promise<RolesSqlInfer | null>
  findByKind(kind: RolesSqlInfer["kind"]): Promise<RolesSqlInfer | null>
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
