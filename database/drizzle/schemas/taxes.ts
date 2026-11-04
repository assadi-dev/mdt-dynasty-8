import { isNull, sql } from "drizzle-orm"
import { integer, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"

// Taxe de l'agence (« Taxe de vente », « Taxe foncière »…), gérée dans l'onglet « Taxes » de la
// page Marges et taxes. Les transactions qui la référenceront restent lisibles après sa
// suppression (suppression douce, `deletedAt`).
export const taxes = pgTable(
  "taxes",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    // Le taux, **entier** : 7 pour 7 %, comme `transaction_types.value`.
    value: integer("value").notNull(),
    description: text("description"),
    ...timestamps,
  },
  // Nom unique parmi les taxes non supprimées, casse ignorée : une taxe supprimée libère son nom.
  (table) => [
    uniqueIndex("taxes_name_active_idx")
      .on(sql`lower(${table.name})`)
      .where(isNull(table.deletedAt)),
  ]
)

export type TaxesSqlInfer = typeof taxes.$inferSelect
export type TaxesSqlInsert = typeof taxes.$inferInsert
