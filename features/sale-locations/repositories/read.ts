import { and, count, eq, isNull } from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import {
  clients,
  employees,
  properties,
  propertyCategories,
  propertyTypes,
  saleLocations,
} from "@/db/schemas"
import type { CollectionConfig } from "@/features/paginations/entities/services"
import { PaginationsServicesImpl } from "@/features/paginations/services"

import type { ListSaleLocationsQuery } from "../dto/schema"
import type {
  ISaleLocationsReadRepository,
  SaleLocationRow,
} from "../entities/repository"

// Les transactions supprimées (suppression douce) ne sont jamais renvoyées.
const notDeleted = isNull(saleLocations.deletedAt)

// Ce que la liste déclare une fois pour la brique `paginations` : le tri (le bien, le client et le
// vendeur se trient par nom), la recherche (le bien, le client et son téléphone, le vendeur, le numéro
// de clé, la facture) et la condition de chaque filtre. Toutes ces colonnes sont lues par les jointures
// de `selectSaleLocations`.
const SALE_LOCATIONS_COLLECTION = {
  sortable: {
    createdAt: saleLocations.createdAt,
    total: saleLocations.total,
    status: saleLocations.status,
    keyNumber: saleLocations.keyNumber,
    invoiceNumber: saleLocations.invoiceNumber,
    property: properties.name,
    client: clients.lastName,
    seller: employees.lastName,
  },
  tieBreaker: saleLocations.id,
  searchable: [
    properties.name,
    clients.firstName,
    clients.lastName,
    clients.phone,
    employees.firstName,
    employees.lastName,
    saleLocations.keyNumber,
    saleLocations.invoiceNumber,
  ],
  filters: {
    status: (value) => eq(saleLocations.status, value),
    commercialMode: (value) => eq(saleLocations.commercialMode, value),
    transactionTypeId: (value) => eq(saleLocations.transactionTypeId, value),
    categoryId: (value) => eq(properties.categoryId, value),
    propertyTypeId: (value) => eq(properties.typeId, value),
    clientId: (value) => eq(saleLocations.clientId, value),
    propertyId: (value) => eq(saleLocations.propertyId, value),
    sellerId: (value) => eq(saleLocations.sellerId, value),
  },
} satisfies CollectionConfig<ListSaleLocationsQuery>

// La transaction, le client, le bien (et les noms de sa catégorie et de son type) et le vendeur. Les fiches
// liées ne sont pas filtrées par `deletedAt` : une vente d'un client supprimé reste lisible. Un bien sans
// catégorie revient avec `category: null`.
function selectSaleLocations() {
  return db
    .select({
      saleLocation: saleLocations,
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
    })
    .from(saleLocations)
    .innerJoin(clients, eq(saleLocations.clientId, clients.id))
    .innerJoin(properties, eq(saleLocations.propertyId, properties.id))
    .leftJoin(
      propertyCategories,
      eq(properties.categoryId, propertyCategories.id)
    )
    .innerJoin(propertyTypes, eq(properties.typeId, propertyTypes.id))
    .innerJoin(employees, eq(saleLocations.sellerId, employees.id))
}

export const SaleLocationsReadRepositoriesImpl: ISaleLocationsReadRepository = {
  async findById(id) {
    const [row] = await selectSaleLocations()
      .where(and(eq(saleLocations.id, id), notDeleted))
      .limit(1)
    return (row satisfies SaleLocationRow | undefined) ?? null
  },

  async findPage(query) {
    const { where, orderBy, limit, offset } = PaginationsServicesImpl.toClauses(
      query,
      SALE_LOCATIONS_COLLECTION
    )
    const scope = and(notDeleted, where)
    const [rows, [{ total }]] = await Promise.all([
      selectSaleLocations()
        .where(scope)
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset),
      // Le total passe par les mêmes jointures : la recherche et le tri lisent le client, le bien et le
      // vendeur.
      db
        .select({ total: count() })
        .from(saleLocations)
        .innerJoin(clients, eq(saleLocations.clientId, clients.id))
        .innerJoin(properties, eq(saleLocations.propertyId, properties.id))
        .innerJoin(employees, eq(saleLocations.sellerId, employees.id))
        .where(scope),
    ])
    return { rows, total, totalPage: toPageCount(total, query.pageSize) }
  },
}
