import { isNull, sql } from "drizzle-orm"
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core"

import { createdUpdatedTimestamps } from "../utils/timestamps"
import { clients } from "./clients"
import { employees } from "./employees"
import { properties } from "./properties"
import { saleLocations } from "./sale-locations"
import {
  transactionCommercialMode,
  transactionTypes,
} from "./transaction-types"

// Suivi d'une location ou d'une vente pour les statistiques du tableau de bord (cf.
// `decisions/statistiques-revenus.md`) : **une ligne par transaction**. Une location rapporte son
// total dès sa création, puis un total de plus à chaque jour entier écoulé, jusqu'à la fin du contrat :
// ce cumul ne se déduit pas de `sale_locations`, qui ne date ni le changement de statut ni la fin
// d'une location. Les colonnes copiées figent la ligne pour les stats (pas de jointure) ; le total d'une
// transaction étant déjà figé, elles ne divergent pas. La ligne ne se supprime pas en douce : la
// suppression de la transaction y met fin (`endedAt`).
export const saleLocationStats = pgTable(
  "sale_location_stats",
  {
    // La transaction suivie : une seule ligne par transaction, sa clé primaire.
    saleLocationId: text("sale_location_id")
      .primaryKey()
      .references(() => saleLocations.id, { onDelete: "restrict" }),
    // Copies de la transaction, en dollars (`total` : marge et taxes comprises).
    basePrice: integer("base_price").notNull(),
    total: integer("total").notNull(),
    // Location (`rental`) ou vente (`sale`), et le type choisi : copiés pour regrouper sans jointure.
    commercialMode: transactionCommercialMode("commercial_mode").notNull(),
    transactionTypeId: text("transaction_type_id")
      .notNull()
      .references(() => transactionTypes.id, { onDelete: "restrict" }),
    // Le vendeur est la **fiche** de l'employé, comme sur `sale_locations`.
    sellerId: text("seller_id")
      .notNull()
      .references(() => employees.id, { onDelete: "restrict" }),
    clientId: text("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "restrict" }),
    // Le `createdAt` de la transaction : le premier jour dû.
    startedAt: timestamp("started_at").notNull(),
    // Vide tant que le contrat court. Posée par le service `sale-locations` : tout statut autre qu'« En
    // cours » ou la suppression y met fin ; un retour à « En cours » la remet à vide.
    endedAt: timestamp("ended_at"),
    // Jours entiers écoulés de `startedAt` à `endedAt`, ou à maintenant si le contrat court (avancé par
    // le cron).
    elapsedDays: integer("elapsed_days").notNull().default(0),
    // **Location seulement** : `total × (elapsedDays + 1)`, le premier jour étant dû. Vide pour une vente.
    accumulatedTotal: integer("accumulated_total"),
    ...createdUpdatedTimestamps,
  },
  (table) => [
    // Le cron ne lit que les contrats en cours : l'index ne garde que ces lignes.
    index("sale_location_stats_running_idx")
      .on(table.saleLocationId)
      .where(isNull(table.endedAt)),
    // Les filtres et regroupements du tableau de bord.
    index("sale_location_stats_started_at_idx").on(table.startedAt),
    index("sale_location_stats_transaction_type_idx").on(
      table.transactionTypeId
    ),
    index("sale_location_stats_seller_idx").on(table.sellerId),
    check(
      "sale_location_stats_prices_check",
      sql`${table.basePrice} >= 0 and ${table.total} >= 0`
    ),
    check(
      "sale_location_stats_elapsed_days_check",
      sql`${table.elapsedDays} >= 0`
    ),
    check(
      "sale_location_stats_period_check",
      sql`${table.endedAt} is null or ${table.endedAt} >= ${table.startedAt}`
    ),
    // Le cumul n'existe que pour une location : une vente n'en a pas, une location en a toujours un.
    check(
      "sale_location_stats_accumulated_check",
      sql`(${table.commercialMode} = 'rental') = (${table.accumulatedTotal} is not null) and (${table.accumulatedTotal} is null or ${table.accumulatedTotal} >= 0)`
    ),
  ]
)

export type SaleLocationStatsSqlInfer = typeof saleLocationStats.$inferSelect
export type SaleLocationStatsSqlInsert = typeof saleLocationStats.$inferInsert
