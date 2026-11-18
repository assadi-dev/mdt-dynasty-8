import { sql } from "drizzle-orm"
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  varchar,
} from "drizzle-orm/pg-core"

import { EMPTY_TIPTAP_DOC, type TipTapDoc } from "../utils/tiptap-doc"
import { timestamps } from "../utils/timestamps"
import { propertyCategories } from "./property-categories"
import { propertyTypes } from "./property-types"

// Coffre de stockage : pas de coffre, sur demande (selon la négociation), ou avec coffre (capacité
// en kg définie dans `chest_capacity`).
export const propertyChestType = pgEnum("property_chest_type", [
  "none",
  "onRequest",
  "chest",
])

// Mode de commercialisation : location (le loyer seul), vente (le prix de vente seul) ou les deux.
export const propertyCommercialMode = pgEnum("property_commercial_mode", [
  "rental",
  "sale",
  "both",
])

// Tout ce que dit la carte du bien, tel que la carte du front le renvoie, sans arrondi : `x`, `y` = le
// repère du bien, `center` = le centre de la vue que le catalogue réaffiche (`[x, y]`), `zoom` = son
// zoom (entier de 1 à 5). Coordonnées du jeu. Défini ici (et non importé de `features/`) : le schéma
// Zod de la feature `properties` le valide et doit rester compatible.
export type PropertyMapViewJson = {
  x: number
  y: number
  center: [number, number]
  zoom: number
}

// Bien immobilier de l'agence (location, vente, ou les deux). Les photos sont dans
// `property_photos` (feature `property-photos`) ; la première est la couverture. Un bien supprimé
// (suppression douce, `deletedAt`) reste lisible pour les ventes et locations qui le référenceront. Le
// nom n'est pas unique : des doublons sont acceptés.
export const properties = pgTable(
  "properties",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    // Facultatif : un bien peut n'avoir aucun type de propriété (`null`). Le type et la catégorie ne se suppriment
    // qu'en douce : un `restrict` empêche une suppression réelle qui laisserait un bien sans catégorie (un `set null`
    // est impossible sur une colonne non nulle) ou pointerait dans le vide.
    typeId: text("type_id").references(() => propertyTypes.id, {
      onDelete: "restrict",
    }),
    // Obligatoire : tout bien a une catégorie (la galerie du catalogue range les biens par catégorie).
    categoryId: text("category_id")
      .notNull()
      .references(() => propertyCategories.id, { onDelete: "restrict" }),
    // L'accroche : la phrase courte qui résume le bien (50 caractères au plus).
    tagline: varchar("tagline", { length: 50 }).notNull(),
    // La description : un document TipTap (`editor.getJSON()`), jamais `null` (un bien sans description a le document d'un
    // éditeur vide). Les fiches V1 sont reprises dans ce format.
    description: jsonb("description")
      .$type<TipTapDoc>()
      .notNull()
      .default(EMPTY_TIPTAP_DOC),
    isFurnished: boolean("is_furnished").notNull().default(false),
    chestType: propertyChestType("chest_type").notNull().default("none"),
    // Capacité du coffre en kg ; 0 sans coffre ou « sur demande » (voir le `check`).
    chestCapacity: integer("chest_capacity").notNull().default(0),
    // Facultative : un bien peut n'avoir aucune adresse (`null`).
    address: text("address"),
    // Le repère du bien et le cadrage de la carte, en un seul objet. `null` : un bien sans repère.
    mapView: jsonb("map_view").$type<PropertyMapViewJson>(),
    commercialMode: propertyCommercialMode("commercial_mode")
      .notNull()
      .default("both"),
    // Prix en dollars ; 0 = « non concerné » (le mode ne comprend pas ce prix, voir le `check`).
    rentalPrice: integer("rental_price").notNull().default(0),
    salePrice: integer("sale_price").notNull().default(0),
    // Visible dans le catalogue public.
    isOnline: boolean("is_online").notNull().default(true),
    // Achetable ou louable. Désactivé, le bien reste visible (s'il est en ligne) mais ne peut être ni
    // acheté ni loué.
    isAvailable: boolean("is_available").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    // La règle « type utilisé par un bien » (suppression d'un type ou d'une catégorie) les interroge.
    index("properties_type_idx").on(table.typeId),
    index("properties_category_idx").on(table.categoryId),
    // Un coffre « avec coffre » a une capacité ; les autres états n'en ont pas.
    check(
      "properties_chest_capacity_check",
      sql`(${table.chestType} = 'chest' and ${table.chestCapacity} > 0) or (${table.chestType} <> 'chest' and ${table.chestCapacity} = 0)`
    ),
    // Les prix du mode sont renseignés (> 0), l'autre est à 0.
    check(
      "properties_commercial_prices_check",
      sql`(${table.commercialMode} = 'rental' and ${table.rentalPrice} > 0 and ${table.salePrice} = 0) or (${table.commercialMode} = 'sale' and ${table.salePrice} > 0 and ${table.rentalPrice} = 0) or (${table.commercialMode} = 'both' and ${table.rentalPrice} > 0 and ${table.salePrice} > 0)`
    ),
  ]
)

export type PropertiesSqlInfer = typeof properties.$inferSelect
export type PropertiesSqlInsert = typeof properties.$inferInsert
