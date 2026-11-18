import {
  and,
  asc,
  eq,
  gte,
  inArray,
  isNull,
  isNotNull,
  lt,
  or,
} from "drizzle-orm"

import { db } from "@/db"
import {
  clients,
  employees,
  properties,
  propertyTypes,
  transactionStats,
  transactionTypes,
  zones,
} from "@/db/schemas"

import type {
  DashboardPeriod,
  DashboardScope,
  IDashboardReadRepository,
} from "../entities/repository"

// Les colonnes d'une ligne de suivi, communes à toutes les lectures de contrats.
const CONTRACT_COLUMNS = {
  transactionId: transactionStats.transactionId,
  transactionTypeId: transactionStats.transactionTypeId,
  commercialMode: transactionStats.commercialMode,
  total: transactionStats.total,
  startedAt: transactionStats.startedAt,
  endedAt: transactionStats.endedAt,
  clientId: transactionStats.clientId,
  sellerId: transactionStats.sellerId,
  propertyId: transactionStats.propertyId,
}

// Le périmètre (l'agence, ou les ventes d'un employé) et la période (début du contrat dans [from, to[) : la même
// règle pour toutes les lectures de contrats, pour que leurs totaux se recoupent.
function scopeAndPeriodFilters(scope: DashboardScope, period: DashboardPeriod) {
  return [
    scope.kind === "own"
      ? eq(transactionStats.sellerId, scope.sellerId!)
      : undefined,
    period.from ? gte(transactionStats.startedAt, period.from) : undefined,
    period.to ? lt(transactionStats.startedAt, period.to) : undefined,
  ]
}

export const DashboardReadRepositoriesImpl: IDashboardReadRepository = {
  async findContracts(scope, period) {
    // Un compte sans fiche employé n'a rien vendu.
    if (scope.kind === "own" && scope.sellerId === null) return []
    return db
      .select(CONTRACT_COLUMNS)
      .from(transactionStats)
      .where(and(...scopeAndPeriodFilters(scope, period)))
  },

  async findZoneContracts(scope, period, zoneIds) {
    if (scope.kind === "own" && scope.sellerId === null) return []
    const rows = await db
      .select({ ...CONTRACT_COLUMNS, zoneId: transactionTypes.zoneId })
      .from(transactionStats)
      // Pas de filtre sur `deletedAt` : une marge supprimée garde le secteur (et le revenu) de ses contrats.
      .innerJoin(
        transactionTypes,
        eq(transactionStats.transactionTypeId, transactionTypes.id)
      )
      .where(
        and(
          ...scopeAndPeriodFilters(scope, period),
          isNotNull(transactionTypes.zoneId),
          zoneIds ? inArray(transactionTypes.zoneId, zoneIds) : undefined
        )
      )
    // `isNotNull` garantit le secteur, mais Drizzle ne resserre pas le type de la colonne : on le fait ici.
    return rows.flatMap(({ zoneId, ...row }) =>
      zoneId === null ? [] : [{ ...row, zoneId }]
    )
  },

  async findZones(zoneIds) {
    if (zoneIds?.length === 0) return []
    // Pas de filtre sur `deletedAt` : un secteur supprimé garde le revenu que ses marges ont rapporté.
    return db
      .select({ id: zones.id, name: zones.name, deletedAt: zones.deletedAt })
      .from(zones)
      .where(zoneIds ? inArray(zones.id, zoneIds) : undefined)
      .orderBy(asc(zones.name), asc(zones.id))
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
