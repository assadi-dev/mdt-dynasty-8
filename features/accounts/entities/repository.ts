import type { UserSqlInfer, UserSqlInsert } from "@/db/schemas"

import type { AuthSessionPayload } from "./type"

export interface IAccountsReadRepository {
  findCurrentSession(): Promise<AuthSessionPayload | null>
  countByRoleId(roleId: string): Promise<number>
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
