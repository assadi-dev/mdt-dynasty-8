import { and, count, eq, isNull } from "drizzle-orm"
import { headers } from "next/headers"

import { db } from "@/db"
import { roles, user } from "@/db/schemas"
import { auth } from "@/lib/auth"

import type { IAccountsReadRepository } from "../entities/repository"

export const AccountsReadRepositoriesImpl: IAccountsReadRepository = {
  async findCurrentSession() {
    return auth.api.getSession({ headers: await headers() })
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
}
