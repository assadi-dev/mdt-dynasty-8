import {
  date,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
} from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"
import { user } from "./auth"
import { medias } from "./medias"
import { zones } from "./zones"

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

// Affectation d'un employé : les zones où il travaille. Un employé peut être affecté à plusieurs zones, et une zone
// accueillir plusieurs employés (relation plusieurs-à-plusieurs). Facultative : un employé sans ligne ici n'est
// affecté à aucune zone. Une zone supprimée en douce (`zones.deletedAt`) garde ses lignes mais n'est plus rendue
// par les lectures ; la suppression définitive d'une fiche ou d'une zone retire ses lignes (cascade).
export const employeeZones = pgTable(
  "employee_zones",
  {
    employeeId: text("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    zoneId: text("zone_id")
      .notNull()
      .references(() => zones.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.employeeId, table.zoneId] }),
    // Les employés d'une zone : la clé primaire ne sert que dans le sens employé → zones.
    index("employee_zones_zone_id_idx").on(table.zoneId),
  ]
)

export type EmployeesSqlInfer = typeof employees.$inferSelect
export type EmployeesSqlInsert = typeof employees.$inferInsert
export type EmployeeSectorsSqlInfer = typeof employeeSectors.$inferSelect
export type EmployeeSectorsSqlInsert = typeof employeeSectors.$inferInsert
export type EmployeeZonesSqlInfer = typeof employeeZones.$inferSelect
export type EmployeeZonesSqlInsert = typeof employeeZones.$inferInsert
