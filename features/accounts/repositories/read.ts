import {
  and,
  count,
  eq,
  exists,
  inArray,
  isNull,
  max,
  not,
  sql,
} from "drizzle-orm"
import { headers } from "next/headers"

import { db } from "@/db"
import {
  account,
  employeeSuspensions,
  employees,
  medias,
  roles,
  session,
  user,
} from "@/db/schemas"
import { personNameSearch } from "@/db/utils/person-name"
import { activeSuspension, hasActiveSuspension } from "@/db/utils/suspensions"
import type { CollectionConfig } from "@/features/paginations/entities/services"
import { PaginationsServicesImpl } from "@/features/paginations/services"
import { auth } from "@/lib/auth"
import { isAPIError } from "better-auth/api"

import type { ListAccountsQuery } from "../dto/schema"
import type { IAccountsReadRepository } from "../entities/repository"

// Code du refus de `verifyPassword` (Better Auth) quand le mot de passe est faux.
const INVALID_PASSWORD_CODE = "INVALID_PASSWORD"

// La liste ne montre que les comptes actifs portés par une fiche : un compte archivé ou sans fiche
// (donnée saisie à la main) n'a rien à y faire.
const listed = and(isNull(user.archivedAt), isNull(employees.deletedAt))

// Une suspension court pour la fiche du compte (`activeSuspension`, la même condition que le hook de
// session). Construite à chaque appel : « maintenant » ne se fige pas au chargement du module.
const suspended = () =>
  exists(
    db
      .select({ id: employeeSuspensions.id })
      .from(employeeSuspensions)
      .where(
        and(
          eq(employeeSuspensions.employeeId, employees.id),
          activeSuspension()
        )
      )
  )

// Début de la session ouverte la plus récente du compte, null sans session.
const lastSignInAt = db
  .select({ value: max(session.createdAt) })
  .from(session)
  .where(eq(session.userId, user.id))

// Pour le tri seulement : sans session, le 1er janvier 1970, pour qu'un compte jamais connecté passe
// en dernier dans l'ordre « le plus récent d'abord ».
const lastSignInSort = sql`coalesce((${lastSignInAt}), to_timestamp(0))`

const ACCOUNTS_COLLECTION = {
  sortable: {
    lastName: employees.lastName,
    email: user.email,
    lastSignInAt: lastSignInSort,
    createdAt: user.createdAt,
  },
  tieBreaker: user.id,
  searchable: [personNameSearch(employees), user.email],
  filters: {
    status: (value) => (value === "suspended" ? suspended() : not(suspended())),
    roleIds: (values) => inArray(user.roleId, values),
  },
} satisfies CollectionConfig<ListAccountsQuery>

export const AccountsReadRepositoriesImpl: IAccountsReadRepository = {
  async findCurrentSession() {
    return auth.api.getSession({ headers: await headers() })
  },

  async findUserById(userId) {
    const [row] = await db
      .select()
      .from(user)
      .where(eq(user.id, userId))
      .limit(1)
    return row ?? null
  },

  // Le compte, sa fiche (jointure directe sur la table partagée, comme `findEmployeeByUserId`) et
  // son rôle. Le total passe par la même jointure de fiche : la recherche lit le nom.
  async findPage(query) {
    const { where, orderBy, limit, offset } = PaginationsServicesImpl.toClauses(
      query,
      ACCOUNTS_COLLECTION
    )
    const scope = and(listed, where)
    const [rows, [{ total }]] = await Promise.all([
      db
        .select({
          account: {
            id: user.id,
            email: user.email,
            createdAt: user.createdAt,
          },
          employee: {
            id: employees.id,
            firstName: employees.firstName,
            lastName: employees.lastName,
          },
          role: {
            id: roles.id,
            name: roles.name,
            level: roles.level,
            kind: roles.kind,
          },
          photoKey: medias.key,
          suspended: sql<boolean>`${suspended()}`,
          lastSignInAt: sql<Date | null>`(${lastSignInAt})`.mapWith(
            (value: string | Date | null) => (value ? new Date(value) : null)
          ),
        })
        .from(user)
        .innerJoin(employees, eq(employees.userId, user.id))
        .leftJoin(roles, eq(user.roleId, roles.id))
        .leftJoin(
          medias,
          and(eq(employees.photoId, medias.id), isNull(medias.deletedAt))
        )
        .where(scope)
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset),
      db
        .select({ total: count() })
        .from(user)
        .innerJoin(employees, eq(employees.userId, user.id))
        .where(scope),
    ])
    return { rows, total }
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
