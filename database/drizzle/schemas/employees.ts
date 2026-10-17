import { date, pgEnum, pgTable, primaryKey, text } from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"
import { user } from "./auth"
import { medias } from "./medias"

export const employeeGender = pgEnum("employee_gender", ["male", "female"])

// Fiche RH. L'employé existe avec ou sans compte de connexion ; un compte, lui, est toujours
// rattaché à un employé (règle tenue par les services : la clé est de ce côté pour que la
// suppression d'un compte délie la fiche sans toucher à la table `user` de Better Auth).
// Pas de colonne « grade » : le grade est le rôle du compte lié (`user.roleId`, via `userId`).
// Un employé sans compte n'a donc pas de grade.
export const employees = pgTable("employees", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  // Compte de connexion (0..1). Un compte supprimé délie la fiche (null).
  userId: text("user_id")
    .unique()
    .references(() => user.id, { onDelete: "set null" }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  gender: employeeGender("gender").notNull(),
  // Date calendaire (`AAAA-MM-JJ`), sans heure ni fuseau.
  birthDate: date("birth_date", { mode: "string" }),
  phone: text("phone"),
  iban: text("iban"),
  // Photo (facultative, nullable) : un fichier de la table `medias`. Null tant qu'aucune
  // photo n'est envoyée ; retirer le média délie la photo.
  photoId: text("photo_id").references(() => medias.id, {
    onDelete: "set null",
  }),
  ...timestamps,
})

// Un employé peut couvrir plusieurs secteurs. Libellé libre pour l'instant : le catalogue
// des secteurs n'est pas défini.
export const employeeSectors = pgTable(
  "employee_sectors",
  {
    employeeId: text("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    sector: text("sector").notNull(),
  },
  (table) => [primaryKey({ columns: [table.employeeId, table.sector] })]
)

export type EmployeesSqlInfer = typeof employees.$inferSelect
export type EmployeesSqlInsert = typeof employees.$inferInsert
export type EmployeeSectorsSqlInfer = typeof employeeSectors.$inferSelect
export type EmployeeSectorsSqlInsert = typeof employeeSectors.$inferInsert
