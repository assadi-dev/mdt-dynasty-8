import {
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  unique,
} from "drizzle-orm/pg-core"

import { galleryCategories } from "./gallery-categories"
import { properties } from "./properties"

// Les biens de chaque catégorie de la Galerie, dans l'ordre : 10 au plus par catégorie (`GALLERY_PROPERTIES_MAX`, vérifié
// à la publication). Un bien peut figurer dans plusieurs catégories, une seule fois par catégorie (la clé primaire), et
// indépendamment de sa propre catégorie (`properties.category_id`).
//
// Retirer une catégorie de la galerie retire ses biens (`cascade`). Un bien supprimé en douce ou hors ligne garde sa
// ligne : les lectures l'écartent ou le signalent.
export const propertyGalleries = pgTable(
  "property_galleries",
  {
    categoryId: text("category_id")
      .notNull()
      .references(() => galleryCategories.categoryId, { onDelete: "cascade" }),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    // Rang dans la catégorie, de 1 à 10. Unique : la publication réécrit toutes les lignes, sans doublon transitoire.
    position: integer("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.categoryId, table.propertyId] }),
    unique("property_galleries_category_position_unique").on(
      table.categoryId,
      table.position
    ),
    index("property_galleries_property_idx").on(table.propertyId),
  ]
)

export type PropertyGalleriesSqlInfer = typeof propertyGalleries.$inferSelect
export type PropertyGalleriesSqlInsert = typeof propertyGalleries.$inferInsert
