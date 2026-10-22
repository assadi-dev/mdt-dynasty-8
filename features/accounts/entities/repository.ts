import type {
  EmployeesSqlInfer,
  EmployeesSqlInsert,
  UserSqlInfer,
  UserSqlInsert,
} from "@/db/schemas"

import type { AuthSessionPayload } from "./type"

// Ce que `accounts` lit de la fiche employé rattachée à un compte : son nom, qui fait foi
// (`user.name`, le nom de la session Better Auth, en est le miroir : cf. `syncMyAccountName`).
// Le rôle, lui, reste
// celui du compte (`user.roleId`) : c'est le grade de l'employé.
export type AccountEmployee = Pick<
  EmployeesSqlInfer,
  "id" | "firstName" | "lastName"
>

export interface IAccountsReadRepository {
  findCurrentSession(): Promise<AuthSessionPayload | null>
  // Fiche (non supprimée) liée au compte, null si aucune.
  findEmployeeByUserId(userId: string): Promise<AccountEmployee | null>
  // Le compte a-t-il une suspension en cours (table `employee_suspensions`, sans fin ou fin pas
  // atteinte) ? C'est ce que le hook de session fait à la connexion, rejoué à chaque requête pour
  // couper aussi une session déjà ouverte.
  hasActiveSuspension(userId: string): Promise<boolean>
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
  // Crée le compte ET la fiche employé qui le porte : un compte est toujours rattaché à
  // un employé. Si la fiche échoue, le compte est supprimé (pas de login sans fiche).
  createWithPassword(
    data: Pick<UserSqlInsert, "name" | "email" | "roleId">,
    password: string,
    employee: Pick<
      EmployeesSqlInsert,
      "firstName" | "lastName" | "gender" | "birthDate" | "phone" | "iban"
    >
  ): Promise<UserSqlInfer>
  updateEmail(userId: string, email: string): Promise<void>
  updateName(userId: string, name: string): Promise<void>
  // Révoque toutes les sessions du compte connecté (appareil courant compris) et retire le
  // cookie de ce navigateur.
  revokeAllSessions(): Promise<void>
  // Supprime le compte de la base (sessions et mots de passe suivent) et archive sa fiche
  // employé (`deletedAt`) ; la fiche perd son lien `userId`. Une seule transaction. Retire
  // ensuite le cookie de session de ce navigateur.
  deleteAccount(userId: string): Promise<void>
}
