import type { UserSqlInfer, UserSqlInsert } from "@/db/schemas"

import type { AuthSessionPayload } from "./type"

export interface IAccountsReadRepository {
  findCurrentSession(): Promise<AuthSessionPayload | null>
  countByRoleId(roleId: string): Promise<number>
  // Au moins un compte dont le rôle est de type `system` (Admin), rôle non supprimé.
  existsWithSystemRole(): Promise<boolean>
}

export interface IAccountsWriteRepository {
  createWithPassword(
    data: Pick<
      UserSqlInsert,
      "name" | "email" | "roleId" | "mustChangePassword"
    >,
    password: string
  ): Promise<UserSqlInfer>
}
