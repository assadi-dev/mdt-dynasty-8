import { timestamp } from "drizzle-orm/pg-core"

// Colonnes d'horodatage réutilisables : `...timestamps` dans la définition d'une table.
// `deletedAt` sert à la suppression douce : une ligne avec `deletedAt` non null est
// considérée supprimée et doit être filtrée par les repositories de lecture.
// Ne pas l'utiliser sur les tables générées par Better Auth (`schemas/auth.ts`).
export const timestamps = {
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  deletedAt: timestamp("deleted_at"),
}
