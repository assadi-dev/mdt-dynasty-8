import { and, count, eq, inArray, isNull, or } from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import {
  clients,
  employees,
  properties,
  propertyCategories,
  propertyTypes,
  transactions,
  transactionTypes,
  zones,
} from "@/db/schemas"
import { personNameSearch } from "@/db/utils/person-name"
import type { CollectionConfig } from "@/features/paginations/entities/services"
import { PaginationsServicesImpl } from "@/features/paginations/services"
import { TRANSACTION_TYPE_NO_ZONE } from "@/features/transaction-types/dto/schema"

import type { ListTransactionsQuery } from "../dto/schema"
import type {
  ITransactionsReadRepository,
  TransactionRow,
} from "../entities/repository"

// Les transactions supprimées (suppression douce) ne sont jamais renvoyées.
const notDeleted = isNull(transactions.deletedAt)

// Ce que la liste déclare une fois pour la brique `paginations` : le tri (le bien, le client et le
// vendeur se trient par nom), la recherche (le bien, le client et son téléphone, le vendeur, le numéro
// de clé, la facture) et la condition de chaque filtre. Toutes ces colonnes sont lues par les jointures
// de `selectTransactions`.
const TRANSACTIONS_COLLECTION = {
  sortable: {
    createdAt: transactions.createdAt,
    total: transactions.total,
    status: transactions.status,
    keyNumber: transactions.keyNumber,
    invoiceNumber: transactions.invoiceNumber,
    property: properties.name,
    client: clients.lastName,
    seller: employees.lastName,
  },
  tieBreaker: transactions.id,
  searchable: [
    properties.name,
    personNameSearch(clients),
    clients.phone,
    personNameSearch(employees),
    transactions.keyNumber,
    transactions.invoiceNumber,
  ],
  filters: {
    statuses: (values) => inArray(transactions.status, values),
    commercialMode: (value) => eq(transactions.commercialMode, value),
    transactionTypeIds: (values) =>
      inArray(transactions.transactionTypeId, values),
    // Les transactions dont la marge a l'un de ces secteurs (marges supprimées comprises : leur historique reste celui
    // du secteur) ; `TRANSACTION_TYPE_NO_ZONE` parmi eux garde aussi celles dont la marge n'a pas de secteur. Une
    // sous-requête : ni jointure ni changement du total.
    zoneIds: (values) => {
      const ids = values.filter((id) => id !== TRANSACTION_TYPE_NO_ZONE)
      return inArray(
        transactions.transactionTypeId,
        db
          .select({ id: transactionTypes.id })
          .from(transactionTypes)
          .where(
            or(
              ids.length > 0
                ? inArray(transactionTypes.zoneId, ids)
                : undefined,
              ids.length < values.length
                ? isNull(transactionTypes.zoneId)
                : undefined
            )
          )
      )
    },
    categoryId: (value) => eq(properties.categoryId, value),
    propertyTypeId: (value) => eq(properties.typeId, value),
    clientId: (value) => eq(transactions.clientId, value),
    propertyId: (value) => eq(transactions.propertyId, value),
    sellerId: (value) => eq(transactions.sellerId, value),
  },
} satisfies CollectionConfig<ListTransactionsQuery>

// La transaction, le client, le bien (et les noms de sa catégorie et de son type) et le vendeur. Les fiches
// liées ne sont pas filtrées par `deletedAt` : une vente d'un client supprimé reste lisible. Le type d'un bien est
// facultatif : la jointure est gauche, une vente d'un bien sans type revient avec `type: null` (une jointure interne la
// ferait disparaître de la liste). La catégorie est obligatoire.
function selectTransactions() {
  return db
    .select({
      transaction: transactions,
      client: {
        id: clients.id,
        firstName: clients.firstName,
        lastName: clients.lastName,
        phone: clients.phone,
      },
      property: {
        id: properties.id,
        name: properties.name,
        category: propertyCategories.name,
        type: propertyTypes.name,
      },
      seller: {
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
      },
      // Le secteur de la marge : lu par jointure gauche, sans filtre de suppression douce (l'historique reste lisible).
      zoneId: transactionTypes.zoneId,
      zoneName: zones.name,
    })
    .from(transactions)
    .innerJoin(clients, eq(transactions.clientId, clients.id))
    .innerJoin(properties, eq(transactions.propertyId, properties.id))
    .innerJoin(
      propertyCategories,
      eq(properties.categoryId, propertyCategories.id)
    )
    .leftJoin(propertyTypes, eq(properties.typeId, propertyTypes.id))
    .innerJoin(employees, eq(transactions.sellerId, employees.id))
    .leftJoin(
      transactionTypes,
      eq(transactions.transactionTypeId, transactionTypes.id)
    )
    .leftJoin(zones, eq(transactionTypes.zoneId, zones.id))
}

export const TransactionsReadRepositoriesImpl: ITransactionsReadRepository = {
  async findById(id) {
    const [row] = await selectTransactions()
      .where(and(eq(transactions.id, id), notDeleted))
      .limit(1)
    return (row satisfies TransactionRow | undefined) ?? null
  },

  async findByIds(ids) {
    if (ids.length === 0) return []
    return selectTransactions().where(
      and(inArray(transactions.id, ids), notDeleted)
    )
  },

  async findPage(query) {
    const { where, orderBy, limit, offset } = PaginationsServicesImpl.toClauses(
      query,
      TRANSACTIONS_COLLECTION
    )
    const scope = and(notDeleted, where)
    const [rows, [{ total }]] = await Promise.all([
      selectTransactions()
        .where(scope)
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset),
      // Le total passe par les mêmes jointures : la recherche et le tri lisent le client, le bien et le
      // vendeur.
      db
        .select({ total: count() })
        .from(transactions)
        .innerJoin(clients, eq(transactions.clientId, clients.id))
        .innerJoin(properties, eq(transactions.propertyId, properties.id))
        .innerJoin(employees, eq(transactions.sellerId, employees.id))
        .where(scope),
    ])
    return { rows, total, totalPage: toPageCount(total, query.pageSize) }
  },
}
