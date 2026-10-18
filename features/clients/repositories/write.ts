import { and, eq, inArray, isNull, type SQL } from "drizzle-orm"

import { db } from "@/db"
import { clients } from "@/db/schemas"

import type { IClientsWriteRepository } from "../entities/repository"

const notDeleted = isNull(clients.deletedAt)

// Suppression douce des clients qui correspondent à `condition`, ceux déjà supprimés exclus.
// Renvoie les ids supprimés.
async function softDelete(condition: SQL) {
  const rows = await db
    .update(clients)
    .set({ deletedAt: new Date() })
    .where(and(condition, notDeleted))
    .returning({ id: clients.id })
  return rows.map((row) => row.id)
}

export const ClientsWriteRepositoriesImpl: IClientsWriteRepository = {
  async create(data) {
    const [row] = await db.insert(clients).values(data).returning()
    return row
  },

  async update(id, data) {
    const [row] = await db
      .update(clients)
      .set(data)
      .where(and(eq(clients.id, id), notDeleted))
      .returning()
    return row ?? null
  },

  async delete(id) {
    return (await softDelete(eq(clients.id, id))).length > 0
  },

  async deleteMany(ids) {
    return softDelete(inArray(clients.id, ids))
  },

  async setIsDeadMany(ids, isDead) {
    const rows = await db
      .update(clients)
      .set({ isDead })
      .where(and(inArray(clients.id, ids), notDeleted))
      .returning({ id: clients.id })
    return rows.map((row) => row.id)
  },
}
