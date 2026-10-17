import type { UserSqlInfer, UserSqlInsert } from "@/db/schemas"

import type { AuthSessionPayload } from "./type"

export interface IAccountsReadRepository {
  findCurrentSession(): Promise<AuthSessionPayload | null>
  countByRoleId(roleId: string): Promise<number>
  // Au moins un compte dont le rôle est de type `system` (Admin), rôle non supprimé.
  existsWithSystemRole(): Promise<boolean>
  // Le mot de passe donné est-il celui du compte connecté ? Faux si non ; une autre
  // erreur (session absente, base injoignable) remonte.
  verifyCurrentPassword(password: string): Promise<boolean>
  // Dernière modification du mot de passe (compte « credential »), null sans mot de passe.
  findPasswordChangedAt(userId: string): Promise<Date | null>
  existsByEmail(email: string): Promise<boolean>
}

export interface IAccountsWriteRepository {
  createWithPassword(
    data: Pick<UserSqlInsert, "name" | "email" | "roleId">,
    password: string
  ): Promise<UserSqlInfer>
  updateEmail(userId: string, email: string): Promise<void>
}
