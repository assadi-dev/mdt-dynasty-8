import { eq } from "drizzle-orm"

import { db } from "@/db"
import {
  clients,
  employees,
  properties,
  transactions,
  transactionStats,
} from "@/db/schemas"

import type { IImportsWriteRepository } from "../entities/repository"

export const ImportsWriteRepositoriesImpl: IImportsWriteRepository = {
  async createProperty(values) {
    const [row] = await db.insert(properties).values(values).returning()
    return row
  },

  async updateProperty(id, changes) {
    await db.update(properties).set(changes).where(eq(properties.id, id))
  },

  async removeProperty(id) {
    await db.delete(properties).where(eq(properties.id, id))
  },

  async createTransaction({ client, seller, transaction, track }) {
    return db.transaction(async (tx) => {
      const clientId =
        "id" in client
          ? client.id
          : (
              await tx
                .insert(clients)
                .values(client.create)
                .returning({ id: clients.id })
            )[0].id
      const sellerId =
        "id" in seller
          ? seller.id
          : (
              await tx
                .insert(employees)
                .values(seller.create)
                .returning({ id: employees.id })
            )[0].id
      const [row] = await tx
        .insert(transactions)
        .values({ ...transaction, clientId, sellerId })
        .returning()
      await tx.insert(transactionStats).values(track(row))
      return row
    })
  },
}
