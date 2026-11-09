import { count, eq, isNull, sql } from "drizzle-orm"
import { pgView } from "drizzle-orm/pg-core"

import { clientDocuments } from "./client-documents"
import { clients } from "./clients"
import { transactions } from "./transactions"

// Les clients de l'agence avec leurs compteurs, pour la liste et la fiche (« 3 contrats • 4 documents »). Une
// vue simple, pas matérialisée : un contrat qui vient d'être enregistré compte tout de suite.
//  - Les clients supprimés en douce n'y figurent pas : les lectures n'ont plus à filtrer `deletedAt`.
//  - `contractCount` : les locations et ventes du client (`transactions`), tous statuts confondus, sans les
//    transactions supprimées en douce. C'est le total de la fiche client sans filtre.
//  - `documentCount` : les documents du client (`client_documents`), sans ceux qui sont supprimés en douce.
// Définie dans son propre fichier : `transactions.ts` importe déjà `clients.ts`, un import dans l'autre
// sens ferait un cycle.
export const clientsWithCounts = pgView("clients_with_counts").as((qb) => {
  const contracts = qb
    .select({
      clientId: transactions.clientId,
      total: count().as("contract_total"),
    })
    .from(transactions)
    .where(isNull(transactions.deletedAt))
    .groupBy(transactions.clientId)
    .as("contracts")

  const documents = qb
    .select({
      clientId: clientDocuments.clientId,
      total: count().as("document_total"),
    })
    .from(clientDocuments)
    .where(isNull(clientDocuments.deletedAt))
    .groupBy(clientDocuments.clientId)
    .as("documents")

  return qb
    .select({
      id: clients.id,
      firstName: clients.firstName,
      lastName: clients.lastName,
      phone: clients.phone,
      gender: clients.gender,
      isDead: clients.isDead,
      contractCount: sql<number>`coalesce(${contracts.total}, 0)::int`.as(
        "contract_count"
      ),
      documentCount: sql<number>`coalesce(${documents.total}, 0)::int`.as(
        "document_count"
      ),
      createdAt: clients.createdAt,
      updatedAt: clients.updatedAt,
    })
    .from(clients)
    .leftJoin(contracts, eq(contracts.clientId, clients.id))
    .leftJoin(documents, eq(documents.clientId, clients.id))
    .where(isNull(clients.deletedAt))
})

export type ClientsWithCountsSqlInfer = typeof clientsWithCounts.$inferSelect
