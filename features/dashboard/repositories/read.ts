import { and, asc, eq, gte, isNull, lt, or } from "drizzle-orm"

import { db } from "@/db"
import { clients, transactionStats, transactionTypes } from "@/db/schemas"

import type { IDashboardReadRepository } from "../entities/repository"

export const DashboardReadRepositoriesImpl: IDashboardReadRepository = {
  async findContracts(scope, period) {
    // Un compte sans fiche employé n'a rien vendu.
    if (scope.kind === "own" && scope.sellerId === null) return []
    return db
      .select({
        transactionTypeId: transactionStats.transactionTypeId,
        commercialMode: transactionStats.commercialMode,
        total: transactionStats.total,
        startedAt: transactionStats.startedAt,
        endedAt: transactionStats.endedAt,
        clientId: transactionStats.clientId,
      })
      .from(transactionStats)
      .where(
        and(
          scope.kind === "own"
            ? eq(transactionStats.sellerId, scope.sellerId!)
            : undefined,
          period.from
            ? gte(transactionStats.startedAt, period.from)
            : undefined,
          period.to ? lt(transactionStats.startedAt, period.to) : undefined
        )
      )
  },

  async findTransactionTypes() {
    // Pas de filtre sur `deletedAt` : un type supprimé garde le revenu qu'il a rapporté.
    return db
      .select({
        id: transactionTypes.id,
        name: transactionTypes.name,
        commercialMode: transactionTypes.commercialMode,
        deletedAt: transactionTypes.deletedAt,
      })
      .from(transactionTypes)
      .orderBy(
        asc(transactionTypes.createdAt),
        asc(transactionTypes.name),
        asc(transactionTypes.id)
      )
  },

  async countClients(since) {
    const [total, atSince] = await Promise.all([
      db.$count(clients, isNull(clients.deletedAt)),
      // Déjà client à `since`, et pas encore supprimé à cet instant.
      db.$count(
        clients,
        and(
          lt(clients.createdAt, since),
          or(isNull(clients.deletedAt), gte(clients.deletedAt, since))
        )
      ),
    ])
    return { total, atSince }
  },
}
