import { and, asc, eq, gte, inArray, isNull, lt, or } from "drizzle-orm"

import { db } from "@/db"
import {
  clients,
  employees,
  properties,
  propertyTypes,
  transactionStats,
  transactionTypes,
} from "@/db/schemas"

import type { IDashboardReadRepository } from "../entities/repository"

export const DashboardReadRepositoriesImpl: IDashboardReadRepository = {
  async findContracts(scope, period) {
    // Un compte sans fiche employé n'a rien vendu.
    if (scope.kind === "own" && scope.sellerId === null) return []
    return db
      .select({
        transactionId: transactionStats.transactionId,
        transactionTypeId: transactionStats.transactionTypeId,
        commercialMode: transactionStats.commercialMode,
        total: transactionStats.total,
        startedAt: transactionStats.startedAt,
        endedAt: transactionStats.endedAt,
        clientId: transactionStats.clientId,
        sellerId: transactionStats.sellerId,
        propertyId: transactionStats.propertyId,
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

  async findSellers(ids) {
    if (ids.length === 0) return []
    // Pas de filtre sur `deletedAt` : une fiche archivée garde son nom dans le classement.
    return db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
      })
      .from(employees)
      .where(inArray(employees.id, ids))
  },

  async findProperties(ids) {
    if (ids.length === 0) return []
    // Pas de filtre sur `deletedAt` : un bien supprimé reste lisible dans l'historique.
    return (
      db
        .select({
          id: properties.id,
          name: properties.name,
          typeName: propertyTypes.name,
        })
        .from(properties)
        // Le type est facultatif : un bien sans type reste dans le classement (`typeName` est alors `null`).
        .leftJoin(propertyTypes, eq(properties.typeId, propertyTypes.id))
        .where(inArray(properties.id, ids))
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
