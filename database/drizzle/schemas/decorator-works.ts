import { index, integer, pgTable, text } from "drizzle-orm/pg-core"

import { createdUpdatedTimestamps } from "../utils/timestamps"
import { decorators } from "./decorators"
import { medias } from "./medias"

// Les réalisations d'un décorateur : une table de liaison ordonnée vers `medias` (le fichier est dans S3, ici
// seulement son rang). La première (`position` 1) sert de fond à sa fiche.
//  - **Pas de `deletedAt`** : retirer une réalisation efface son fichier du stockage et sa ligne, sans restauration.
//  - `media_id` unique : un fichier n'est la réalisation que d'un décorateur, et une seule fois (l'effacer ne
//    retire donc rien à un autre).
//  - La suppression d'un décorateur est douce : le `cascade` ne se déclenche pas, c'est le service qui efface.
export const decoratorWorks = pgTable(
  "decorator_works",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    decoratorId: text("decorator_id")
      .notNull()
      .references(() => decorators.id, { onDelete: "cascade" }),
    mediaId: text("media_id")
      .notNull()
      .unique()
      .references(() => medias.id, { onDelete: "cascade" }),
    // Rang d'affichage, 1 = en premier. Sans unicité : réordonner crée des doublons transitoires.
    position: integer("position").notNull(),
    ...createdUpdatedTimestamps,
  },
  (table) => [
    index("decorator_works_order_idx").on(table.decoratorId, table.position),
  ]
)

export type DecoratorWorksSqlInfer = typeof decoratorWorks.$inferSelect
export type DecoratorWorksSqlInsert = typeof decoratorWorks.$inferInsert
