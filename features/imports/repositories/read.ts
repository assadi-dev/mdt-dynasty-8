import { and, eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import {
  clients,
  employees,
  properties,
  transactions,
  transactionTypes,
} from "@/db/schemas"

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
}
