import { and, eq, isNotNull, isNull, notInArray, or, sql } from "drizzle-orm"
import { getTableConfig } from "drizzle-orm/pg-core"

import { db } from "@/db"
import {
  employees,
  medias,
  properties,
  propertyPhotos,
  roles,
  user,
} from "@/db/schemas"

import type { IDatabaseWriteRepository } from "../entities/repository"
import { TRUNCATE_PLANS } from "./truncate-plan"

export const DatabaseWriteRepositoriesImpl: IDatabaseWriteRepository = {
  async truncate(scope) {
    const plan = TRUNCATE_PLANS[scope]
    return db.transaction(async (tx) => {
      // Les comptes qui survivent : ceux du rôle système. Aucun, et rien n'est écrit (la base ne se vide pas si plus personne ne peut s'y connecter).
      const kept = await tx
        .select({ id: user.id })
        .from(user)
        .innerJoin(roles, eq(roles.id, user.roleId))
        .where(eq(roles.kind, "system"))
      if (kept.length === 0) return null
      const keptIds = kept.map(({ id }) => id)

      // 1. Les tables de données, d'un seul `TRUNCATE` (sans CASCADE) : toutes celles qui se référencent sont dans la liste.
      await tx.execute(
        sql`truncate table ${sql.join(
          plan.wiped.map((table) => sql`${table}`),
          sql`, `
        )}`
      )

      // 2. Les fiches des employés qui n'ont pas de compte système (celles sans compte, archivées comprises). Leurs secteurs, zones et
      // suspensions partent par cascade ; ce qui les référençait en restriction (transactions, journal) vient d'être vidé.
      const removedEmployees = await tx
        .delete(employees)
        .where(
          or(isNull(employees.userId), notInArray(employees.userId, keptIds))
        )
        .returning({ id: employees.id })

      // 3. Les comptes de connexion qui ne sont pas système ; leurs comptes (mot de passe) et leurs sessions partent par cascade.
      const removedAccounts = await tx
        .delete(user)
        .where(notInArray(user.id, keptIds))
        .returning({ id: user.id })

      // 4. Les médias : ne restent que les photos des fiches conservées, et — avec le catalogue — celles des photos des biens. Les fichiers du
      // stockage ne sont pas touchés.
      const keptMedias = [
        tx
          .select({ id: employees.photoId })
          .from(employees)
          .where(isNotNull(employees.photoId)),
        ...(plan.keepsPropertyMedias
          ? [tx.select({ id: propertyPhotos.mediaId }).from(propertyPhotos)]
          : []),
      ]
      const removedMedias = await tx
        .delete(medias)
        .where(and(...keptMedias.map((kept) => notInArray(medias.id, kept))))
        .returning({ id: medias.id })

      return {
        truncated: plan.wiped.map((table) => getTableConfig(table).name),
        kept: {
          accounts: keptIds.length,
          employees: await tx.$count(employees),
          properties: await tx.$count(properties),
        },
        removed: {
          accounts: removedAccounts.length,
          employees: removedEmployees.length,
          medias: removedMedias.length,
        },
      }
    })
  },
}
