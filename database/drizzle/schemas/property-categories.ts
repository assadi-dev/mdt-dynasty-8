import { isNull, sql } from "drizzle-orm"
import { pgTable, text, uniqueIndex } from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"

// Catégorie de bien : un second axe de classement des biens, indépendant du type
// (`property_types`). Les biens qui la référencent restent lisibles après sa suppression
// (suppression douce, `deletedAt`).
export const propertyCategories = pgTable(
  "property_categories",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    ...timestamps,
  },
  // Nom unique parmi les catégories non supprimées, casse ignorée : une catégorie supprimée
  // libère son nom.
  (table) => [
    uniqueIndex("property_categories_name_active_idx")
      .on(sql`lower(${table.name})`)
      .where(isNull(table.deletedAt)),
  ]
)

export type PropertyCategoriesSqlInfer = typeof propertyCategories.$inferSelect
export type PropertyCategoriesSqlInsert = typeof propertyCategories.$inferInsert
