import { timestamp } from "drizzle-orm/pg-core"

// Dates de création et de dernière modification, pour une table dont les lignes ne se
// suppriment pas en douce (historique, journal).
export const createdUpdatedTimestamps = {
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
}

// Colonnes d'horodatage réutilisables : `...timestamps` dans la définition d'une table.
// `deletedAt` sert à la suppression douce : une ligne avec `deletedAt` non null est
// considérée supprimée et doit être filtrée par les repositories de lecture.
// Ne pas l'utiliser sur les tables générées par Better Auth (`schemas/auth.ts`).
export const timestamps = {
  ...createdUpdatedTimestamps,
  deletedAt: timestamp("deleted_at"),
}
