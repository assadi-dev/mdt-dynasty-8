import { sql } from "drizzle-orm"
import { check, integer, pgTable, text, unique } from "drizzle-orm/pg-core"

import { properties } from "./properties"

// Les biens d'exception de l'accueil (section « Nos Biens d'Exception »), dans l'ordre : la position 1 est la grande
// carte, les 2 et 3 forment la colonne de gauche, les 4 et 5 celle de droite.
//
// **La base garantit la limite de 5** : des positions uniques, comprises entre 1 et 5, ne laissent pas de place à une
// sixième ligne (`FEATURED_PROPERTIES_MAX`, `features/featured-properties/dto/schema.ts`). Un bien n'y figure qu'une fois
// (la clé primaire).
//
// Un bien supprimé en douce ou hors ligne garde sa ligne : les lectures l'écartent ou le signalent, et il retrouve sa
// place s'il revient. Pas de `...timestamps` : ces lignes sont un réglage réécrit à chaque publication.
export const featuredProperties = pgTable(
  "featured_properties",
  {
    propertyId: text("property_id")
      .primaryKey()
      .references(() => properties.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
  },
  (table) => [
    unique("featured_properties_position_unique").on(table.position),
    check(
      "featured_properties_position_check",
      sql`${table.position} between 1 and 5`
    ),
  ]
)

export type FeaturedPropertiesSqlInfer = typeof featuredProperties.$inferSelect
export type FeaturedPropertiesSqlInsert = typeof featuredProperties.$inferInsert
