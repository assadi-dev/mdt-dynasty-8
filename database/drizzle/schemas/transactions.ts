import { sql } from "drizzle-orm"
import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
} from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"
import { clients } from "./clients"
import { employees } from "./employees"
import { properties } from "./properties"
import {
  transactionCommercialMode,
  transactionTypes,
} from "./transaction-types"

// Statut d'une location ou d'une vente (cf. `maquette/decisions/bo-locations-ventes.md`) : « En cours »
// à la création, puis l'une des quatre issues de la V1.
export const transactionStatus = pgEnum("transaction_status", [
  "ongoing",
  "terminated",
  "investigation",
  "missing",
  "deceased",
])

// La marge appliquée, telle qu'elle était au moment de l'enregistrement : le nom du type de
// transaction, son pourcentage entier (20 pour 20 %) et son sens. Une copie, pas un lien : modifier ou
// supprimer le type dans Marges et taxes ne change jamais une transaction passée. Défini ici (et non importé
// de `features/`) : le schéma Zod de la feature `transactions` le valide et doit rester compatible.
export type TransactionMarginJson = {
  name: string
  value: number
  operator: "increase" | "decrease"
}

// Une taxe cochée, figée de la même façon : son nom, son type et sa valeur entière (7 pour 7 % si `percent`,
// 500 pour 500 $ si `fixed`). Une taxe s'ajoute toujours au prix. `type` manque aux lignes enregistrées avant
// que les taxes aient un type (04/11/2026) : c'étaient toutes des pourcentages, la lecture le complète.
export type TransactionTaxJson = {
  name: string
  type?: "fixed" | "percent"
  value: number
}

// Location ou vente d'un bien à un client (« Locations - Ventes »). Le client, le bien, le vendeur et le
// type sont des liens (`restrict` : leur suppression est douce, jamais réelle) ; le prix, la marge et
// les taxes sont des copies figées, réécrites par la seule correction de la transaction. Total = `basePrice` + marge (`adjustPrice`) + chaque taxe sur le
// prix après marge (`lib/price-adjustment.ts`), recalculé par le serveur. Une transaction supprimée
// (suppression douce, `deletedAt`) n'est plus listée.
export const transactions = pgTable(
  "transactions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    clientId: text("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "restrict" }),
    // Le vendeur est la **fiche** de l'employé connecté, pas son compte : la fiche survit à un compte
    // supprimé (archivée), l'historique garde donc son vendeur.
    sellerId: text("seller_id")
      .notNull()
      .references(() => employees.id, { onDelete: "restrict" }),
    // Le type choisi (sa marge est copiée dans `margin`, son nom aussi). Il dit si la transaction est une
    // location ou une vente (`commercialMode`).
    transactionTypeId: text("transaction_type_id")
      .notNull()
      .references(() => transactionTypes.id, { onDelete: "restrict" }),
    // Copie du mode du type : le loyer (`rental`) ou le prix de vente (`sale`) du bien est la base.
    commercialMode: transactionCommercialMode("commercial_mode").notNull(),
    status: transactionStatus("status").notNull().default("ongoing"),
    // Remise des clés : le nombre remis et le numéro de la clé (texte : un numéro n'est pas une quantité).
    keyCount: integer("key_count").notNull(),
    keyNumber: text("key_number").notNull(),
    // Facultatif.
    invoiceNumber: text("invoice_number"),
    // Le prix de départ, en dollars : celui du bien selon le mode, ou le prix négocié saisi par
    // l'employé à l'étape 2.
    basePrice: integer("base_price").notNull(),
    // La marge du type, figée (voir `TransactionMarginJson`). Toujours présente : un pourcentage à 0
    // ne change pas le prix.
    margin: jsonb("margin").$type<TransactionMarginJson>().notNull(),
    // Les taxes cochées, dans l'ordre de la liste ; vide si aucune.
    taxes: jsonb("taxes")
      .$type<TransactionTaxJson[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    // Le total une fois la marge et les taxes appliquées, en dollars : gardé pour que l'historique ne
    // bouge pas si la règle d'arrondi change, et pour trier la liste.
    total: integer("total").notNull(),
    ...timestamps,
  },
  (table) => [
    // Les règles « client / bien / type utilisé par une transaction » (suppression) et les filtres de
    // la liste les interrogent ; `created_at` porte le tri par défaut (date décroissante).
    index("transactions_client_idx").on(table.clientId),
    index("transactions_property_idx").on(table.propertyId),
    index("transactions_seller_idx").on(table.sellerId),
    index("transactions_transaction_type_idx").on(table.transactionTypeId),
    index("transactions_status_idx").on(table.status),
    index("transactions_created_at_idx").on(table.createdAt),
    check("transactions_key_count_check", sql`${table.keyCount} >= 1`),
    check(
      "transactions_prices_check",
      sql`${table.basePrice} >= 0 and ${table.total} >= 0`
    ),
    // `taxes` est une liste, `margin` un objet : la base refuse tout autre JSON.
    check(
      "transactions_json_check",
      sql`jsonb_typeof(${table.margin}) = 'object' and jsonb_typeof(${table.taxes}) = 'array'`
    ),
  ]
)

export type TransactionsSqlInfer = typeof transactions.$inferSelect
export type TransactionsSqlInsert = typeof transactions.$inferInsert
