import { isNull, sql } from "drizzle-orm"
import {
  integer,
  pgEnum,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"

// Ce que `value` exprime pour une taxe :
//  - `fixed`   (fixe)        : un montant en dollars, ajouté tel quel au prix ;
//  - `percent` (pourcentage) : un pourcentage entier du prix, comme `transaction_types.value`.
export const taxType = pgEnum("tax_type", ["fixed", "percent"])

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
    // Un entier dont le sens dépend de `type` : 7 pour 7 % (`percent`), 500 pour 500 $ (`fixed`).
    value: integer("value").notNull(),
    // Fixe ou pourcentage. Le défaut ne sert qu'à remplir les lignes qui existaient avant cette
    // colonne (toutes des pourcentages) : l'API exige que l'appelant choisisse (`createTaxSchema`).
    type: taxType("type").notNull().default("percent"),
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
