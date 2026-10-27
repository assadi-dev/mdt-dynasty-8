import { count, eq, isNull, sql } from "drizzle-orm"
import { pgView } from "drizzle-orm/pg-core"

import { clients } from "./clients"
import { saleLocations } from "./sale-locations"

// Les clients de l'agence avec leurs compteurs, pour la liste et la fiche (« 3 contrats • 4 documents »). Une
// vue simple, pas matérialisée : un contrat qui vient d'être enregistré compte tout de suite.
//  - Les clients supprimés en douce n'y figurent pas : les lectures n'ont plus à filtrer `deletedAt`.
//  - `contractCount` : les locations et ventes du client (`sale_locations`), tous statuts confondus, sans les
//    transactions supprimées en douce. C'est le total de la fiche client sans filtre.
//  - `documentCount` : PROVISOIRE, 0 pour tous. Aucune table ne rattache encore un fichier à un client
//    (`medias` est générique) ; à remplacer par le comptage de la table des documents quand elle existe
//    (`pnpm db:generate` recrée la vue).
// Définie dans son propre fichier : `sale-locations.ts` importe déjà `clients.ts`, un import dans l'autre
// sens ferait un cycle.
export const clientsWithCounts = pgView("clients_with_counts").as((qb) => {
  const contracts = qb
    .select({
      clientId: saleLocations.clientId,
      total: count().as("total"),
    })
    .from(saleLocations)
    .where(isNull(saleLocations.deletedAt))
    .groupBy(saleLocations.clientId)
    .as("contracts")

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
      documentCount: sql<number>`0`.as("document_count"),
      createdAt: clients.createdAt,
      updatedAt: clients.updatedAt,
    })
    .from(clients)
    .leftJoin(contracts, eq(contracts.clientId, clients.id))
    .where(isNull(clients.deletedAt))
})

export type ClientsWithCountsSqlInfer = typeof clientsWithCounts.$inferSelect
