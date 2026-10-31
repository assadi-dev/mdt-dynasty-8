import { boolean, index, pgTable, text } from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"
import { employees } from "./employees"

// Un lien de la page « Liens utiles » (feature `links`, ressource RBAC `link`). Personnel
// (`isPublic` faux) : seul son auteur le voit. Public : toute l'équipe le voit, en tête de liste ;
// c'est la direction qui publie (`link:publish`). Suppression douce (`deletedAt`).
export const bookmarks = pgTable(
  "bookmarks",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    title: text("title").notNull(),
    // Facultative : vide = pas de description (null en base).
    description: text("description"),
    url: text("url").notNull(),
    isPublic: boolean("is_public").notNull().default(false),
    // L'auteur : la fiche employé, pas le compte (un compte peut disparaître, la fiche est
    // archivée). Une fiche supprimée pour de bon ne retire pas ses liens publics de la liste de
    // l'équipe (null) ; ses liens personnels, que plus personne ne voit, restent orphelins.
    employeeId: text("employee_id").references(() => employees.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (table) => [
    index("bookmarks_employee_id_idx").on(table.employeeId),
    index("bookmarks_is_public_idx").on(table.isPublic),
  ]
)

export type BookmarksSqlInfer = typeof bookmarks.$inferSelect
export type BookmarksSqlInsert = typeof bookmarks.$inferInsert
