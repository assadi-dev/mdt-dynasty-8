import { isNull, sql } from "drizzle-orm"
import {
  integer,
  pgEnum,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"

// Le sens dans lequel un type de transaction applique son pourcentage au prix :
//  - `increase` (augmentation) : on ajoute `value` % du prix de base ;
//  - `decrease` (réduction)     : on retire `value` % du prix de base.
// Formule : `base + sign * ((base * value) / 100)`, `sign` valant 1 pour `increase` et -1 pour `decrease`
// (cf. `decisions/types-de-transaction.md`).
export const transactionOperator = pgEnum("transaction_operator", [
  "increase",
  "decrease",
])

// Ce que le type commercialise : une location (`rental`) ou une vente (`sale`). Mêmes valeurs que le mode
// de commercialisation d'un bien (`property_commercial_mode`, sans `both`) : le type choisi dit quel prix
// du bien sert de base, le loyer ou le prix de vente (cf. `decisions/types-de-transaction.md`).
export const transactionCommercialMode = pgEnum("transaction_commercial_mode", [
  "rental",
  "sale",
])

// Type de transaction (« Location LS », « Ventes Blaine County »…) : le choix proposé quand on
// enregistre une location ou une vente. Les transactions qui le référenceront restent
// lisibles après sa suppression (suppression douce, `deletedAt`).
export const transactionTypes = pgTable(
  "transaction_types",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    // Le pourcentage du type, **entier** : 20 pour 20 % (l'ancienne valeur décimale 0.8 était le
    // coefficient 1 − 0.20). Son sens, augmentation ou réduction, est `operator`.
    value: integer("value").notNull(),
    // Augmentation ou réduction. Le défaut ne sert qu'à remplir les lignes qui existaient avant
    // cette colonne : l'API exige que l'appelant choisisse (`createTransactionTypeSchema`).
    operator: transactionOperator("operator").notNull().default("increase"),
    // Location ou vente. Le défaut ne sert qu'à remplir les lignes qui existaient avant cette colonne
    // (les « Ventes … » sont à corriger ensuite) : l'API exige que l'appelant choisisse.
    commercialMode: transactionCommercialMode("commercial_mode")
      .notNull()
      .default("rental"),
    ...timestamps,
  },
  // Nom unique parmi les types non supprimés, casse ignorée : un type supprimé libère son nom.
  (table) => [
    uniqueIndex("transaction_types_name_active_idx")
      .on(sql`lower(${table.name})`)
      .where(isNull(table.deletedAt)),
  ]
)

export type TransactionTypesSqlInfer = typeof transactionTypes.$inferSelect
export type TransactionTypesSqlInsert = typeof transactionTypes.$inferInsert
