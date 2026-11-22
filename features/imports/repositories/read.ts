import { and, asc, eq, isNull, sql } from "drizzle-orm"

import { db } from "@/db"
import {
  clients,
  employees,
  medias,
  properties,
  propertyCategories,
  propertyPhotos,
  propertyTypes,
  transactions,
  transactionTypes,
} from "@/db/schemas"
import { activePropertyPhoto } from "@/db/utils/property-photos"

import type { IImportsReadRepository } from "../entities/repository"

export const ImportsReadRepositoriesImpl: IImportsReadRepository = {
  async findClientsCreatedAt(createdAt) {
    return db
      .select()
      .from(clients)
      .where(and(eq(clients.createdAt, createdAt), isNull(clients.deletedAt)))
  },

  async findEmployeesCreatedAt(createdAt) {
    return db.select().from(employees).where(eq(employees.createdAt, createdAt))
  },

  async findPropertiesCreatedAt(createdAt) {
    return db
      .select({ id: properties.id, name: properties.name })
      .from(properties)
      .where(
        and(eq(properties.createdAt, createdAt), isNull(properties.deletedAt))
      )
  },

  async findTransactionTypes() {
    return db
      .select()
      .from(transactionTypes)
      .where(isNull(transactionTypes.deletedAt))
  },

  async findTransaction({
    clientId,
    propertyId,
    transactionTypeId,
    createdAt,
  }) {
    const [row] = await db
      .select({ id: transactions.id })
      .from(transactions)
      .where(
        and(
          eq(transactions.clientId, clientId),
          eq(transactions.propertyId, propertyId),
          eq(transactions.transactionTypeId, transactionTypeId),
          eq(transactions.createdAt, createdAt),
          isNull(transactions.deletedAt)
        )
      )
      .limit(1)
    return row ?? null
  },

  async findPropertyCategories() {
    return db
      .select({ id: propertyCategories.id, name: propertyCategories.name })
      .from(propertyCategories)
      .where(isNull(propertyCategories.deletedAt))
  },

  async findPropertyTypes() {
    return db
      .select({ id: propertyTypes.id, name: propertyTypes.name })
      .from(propertyTypes)
      .where(isNull(propertyTypes.deletedAt))
  },

  async findPropertiesByName(name) {
    return db
      .select()
      .from(properties)
      .where(
        and(
          sql`lower(btrim(${properties.name})) = ${name.trim().toLowerCase()}`,
          isNull(properties.deletedAt)
        )
      )
  },

  async findPropertyPhotos(propertyId) {
    return db
      .select({ originalName: medias.originalName, size: medias.size })
      .from(propertyPhotos)
      .innerJoin(medias, eq(medias.id, propertyPhotos.mediaId))
      .where(
        and(eq(propertyPhotos.propertyId, propertyId), activePropertyPhoto)
      )
      .orderBy(asc(propertyPhotos.position), asc(propertyPhotos.id))
  },
}
