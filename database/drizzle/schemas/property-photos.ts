import { isNull } from "drizzle-orm"
import { index, integer, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"
import { medias } from "./medias"
import { properties } from "./properties"

// Les photos d'un bien : une table de liaison ordonnée vers `medias` (le fichier est dans S3, ici
// seulement son rang). Retirer une photo la supprime en douce (`deletedAt`) : elle peut revenir
// pendant 30 jours (la suppression définitive viendra avec la feature `storage`). La photo de
// couverture du bien est sa première photo (`position` 1) : pas de colonne à part.
export const propertyPhotos = pgTable(
  "property_photos",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    mediaId: text("media_id")
      .notNull()
      .references(() => medias.id, { onDelete: "cascade" }),
    // Rang d'affichage parmi les photos actives, 1 = en premier. Sans unicité : réordonner crée des
    // doublons transitoires (les lectures départagent par `id`). Une photo retirée garde son ancien rang.
    position: integer("position").notNull(),
    ...timestamps,
  },
  (table) => [
    // Un média ne figure qu'une fois parmi les photos actives d'un bien ; une photo retirée libère sa
    // place (la même photo peut revenir).
    uniqueIndex("property_photos_active_idx")
      .on(table.propertyId, table.mediaId)
      .where(isNull(table.deletedAt)),
    index("property_photos_order_idx").on(table.propertyId, table.position),
  ]
)

export type PropertyPhotosSqlInfer = typeof propertyPhotos.$inferSelect
export type PropertyPhotosSqlInsert = typeof propertyPhotos.$inferInsert
