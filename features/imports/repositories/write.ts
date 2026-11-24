import { and, eq } from "drizzle-orm"

import { db } from "@/db"
import {
  auditLogs,
  clients,
  employees,
  properties,
  transactions,
  transactionStats,
  type AuditLogsSqlInsert,
} from "@/db/schemas"

import type {
  IImportsWriteRepository,
  ImportedJournalWrite,
} from "../entities/repository"

// Le type de l'exécuteur d'une transaction SQL (`db.transaction(async (tx) => …)`), ou de `db` lui-même.
type Executor = Pick<typeof db, "insert" | "update">

// La ligne du journal d'une transaction : une seule par transaction (même ressource, même action, même cible). Existante, elle est
// réécrite — l'auteur, la date, les libellés et la saisie suivent la transaction ; sinon elle est créée. `id`, `action`, `resource`
// et `targetId` ne bougent pas : c'est ce qui l'identifie. Aucune contrainte d'unicité en base : comme pour les clients, ne pas lancer
// deux passages de la reprise à la fois.
async function upsertJournal(
  executor: Executor,
  row: AuditLogsSqlInsert
): Promise<ImportedJournalWrite> {
  // Sans cible, rien ne dit de quelle ligne il s'agit : jamais de mise à jour (elle toucherait toutes les lignes de l'action).
  if (row.targetId) {
    const updated = await executor
      .update(auditLogs)
      .set({
        authorId: row.authorId,
        category: row.category,
        targetLabel: row.targetLabel,
        searchText: row.searchText,
        data: row.data,
        createdAt: row.createdAt,
      })
      .where(
        and(
          eq(auditLogs.resource, row.resource),
          eq(auditLogs.action, row.action),
          eq(auditLogs.targetId, row.targetId)
        )
      )
      .returning({ id: auditLogs.id })
    if (updated.length > 0) return "updated"
  }

  await executor.insert(auditLogs).values(row)
  return "created"
}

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

  async createTransaction({ client, seller, transaction, track, journal }) {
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
      await upsertJournal(tx, journal(row))
      return row
    })
  },

  async upsertTransactionJournal(row) {
    return db.transaction((tx) => upsertJournal(tx, row))
  },
}
