import { isNull, sql } from "drizzle-orm"
import {
  doublePrecision,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"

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
    // Valeur numérique du type : décimale et négative permises (« -0.80 »). Double précision :
    // un nombre JavaScript s'y écrit et s'y relit sans perte (`real`, en simple précision,
    // rendrait 0.8 en 0.800000011920929).
    value: doublePrecision("value").notNull(),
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
