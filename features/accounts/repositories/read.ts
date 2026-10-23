import { and, count, eq, isNull } from "drizzle-orm"
import { headers } from "next/headers"

import { db } from "@/db"
import { account, employees, roles, user } from "@/db/schemas"
import { hasActiveSuspension } from "@/db/utils/suspensions"
import { auth } from "@/lib/auth"
import { isAPIError } from "better-auth/api"

import type { IAccountsReadRepository } from "../entities/repository"

// Code du refus de `verifyPassword` (Better Auth) quand le mot de passe est faux.
const INVALID_PASSWORD_CODE = "INVALID_PASSWORD"

export const AccountsReadRepositoriesImpl: IAccountsReadRepository = {
  async findCurrentSession() {
    return auth.api.getSession({ headers: await headers() })
  },

  // La fiche vit dans la table `employees` (feature `employees`) : lue ici par jointure
  // directe sur la table partagée, comme `roles` plus bas, pour ne pas faire dépendre
  // `accounts` du service `employees` (qui dépend lui-même de `accounts`).
  async findEmployeeByUserId(userId) {
    const [row] = await db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
      })
      .from(employees)
      .where(and(eq(employees.userId, userId), isNull(employees.deletedAt)))
      .limit(1)
    return row ?? null
  },

  // Même lecture que le hook de session de `lib/auth.ts` : une seule définition de « suspendu »
  // (`database/drizzle/utils/suspensions.ts`).
  async hasActiveSuspension(userId) {
    return hasActiveSuspension(userId)
  },

  async countByRoleId(roleId) {
    const [row] = await db
      .select({ value: count() })
      .from(user)
      .where(eq(user.roleId, roleId))
    return row?.value ?? 0
  },

  // Une seule requête, `limit 1` : elle part à chaque chargement de page tant qu'aucun
  // cache n'est posé. Jointure sur la table des rôles (table partagée, pas le repository
  // de la feature `roles`).
  async existsWithSystemRole() {
    const [row] = await db
      .select({ id: user.id })
      .from(user)
      .innerJoin(roles, eq(user.roleId, roles.id))
      .where(and(eq(roles.kind, "system"), isNull(roles.deletedAt)))
      .limit(1)
    return row !== undefined
  },

  // Même vérification (hachage compris) que le changement de mot de passe de Better Auth.
  // Appel serveur direct : la limite de requêtes des routes HTTP ne s'y applique pas.
  async verifyCurrentPassword(password) {
    try {
      await auth.api.verifyPassword({
        body: { password },
        headers: await headers(),
      })
      return true
    } catch (error) {
      if (isAPIError(error) && error.body?.code === INVALID_PASSWORD_CODE) {
        return false
      }
      throw error
    }
  },

  async findPasswordChangedAt(userId) {
    const [row] = await db
      .select({ updatedAt: account.updatedAt })
      .from(account)
      .where(
        and(eq(account.userId, userId), eq(account.providerId, "credential"))
      )
      .limit(1)
    return row?.updatedAt ?? null
  },

  async existsByEmail(email) {
    const [row] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, email))
      .limit(1)
    return row !== undefined
  },
}
