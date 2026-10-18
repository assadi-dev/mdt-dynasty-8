import { isNull, sql } from "drizzle-orm"
import {
  boolean,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"

// Type de bien (« Appartement », « Garage », « Prestige Sud »…) : la liste qui sert de filtre
// au catalogue et de choix dans l'éditeur de bien. Les biens qui le référencent restent
// lisibles après sa suppression (suppression douce, `deletedAt`).
export const propertyTypes = pgTable(
  "property_types",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    // Ordre d'affichage, 1 = en premier. Pas d'unicité : deux types peuvent partager une
    // position le temps d'un réordonnancement, les lectures départagent par `id`.
    position: integer("position").notNull(),
    // Faux : le type n'est plus proposé dans le catalogue public, sans être supprimé.
    isVisible: boolean("is_visible").notNull().default(true),
    ...timestamps,
  },
  // Nom unique parmi les types non supprimés, casse ignorée : un type supprimé libère son nom.
  (table) => [
    uniqueIndex("property_types_name_active_idx")
      .on(sql`lower(${table.name})`)
      .where(isNull(table.deletedAt)),
  ]
)

export type PropertyTypesSqlInfer = typeof propertyTypes.$inferSelect
export type PropertyTypesSqlInsert = typeof propertyTypes.$inferInsert
