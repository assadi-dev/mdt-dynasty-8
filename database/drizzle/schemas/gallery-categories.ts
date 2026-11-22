import { boolean, integer, pgTable, text } from "drizzle-orm/pg-core"

import { propertyCategories } from "./property-categories"

// Les catégories de biens retenues pour la section Galerie de l'accueil : 10 au plus (`GALLERY_CATEGORIES_MAX`, vérifié
// à la publication, une contrainte SQL ne sait pas compter les lignes). Le nom reste celui de `property_categories`.
//
// Pas de `...timestamps` : ces lignes sont un réglage, remplacé en entier à chaque publication (cf.
// `decisions/galerie.md`). Une catégorie supprimée en douce garde sa ligne jusqu'à la publication suivante ; les lectures
// l'écartent.
export const galleryCategories = pgTable("gallery_categories", {
  categoryId: text("category_id")
    .primaryKey()
    .references(() => propertyCategories.id, { onDelete: "cascade" }),
  // Ordre d'apparition sur l'accueil, de 1 à 10.
  position: integer("position").notNull(),
  // L'œil du back-office : `false` masque la catégorie du site sans la retirer de la galerie.
  isVisible: boolean("is_visible").notNull().default(true),
})

export type GalleryCategoriesSqlInfer = typeof galleryCategories.$inferSelect
export type GalleryCategoriesSqlInsert = typeof galleryCategories.$inferInsert
