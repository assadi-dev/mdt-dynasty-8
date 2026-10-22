import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import { createdUpdatedTimestamps } from "../utils/timestamps"
import { employees } from "./employees"

// Historique des suspensions d'un employé : une ligne par suspension, jamais supprimée (pas de
// `deletedAt`). Une suspension est **en cours** tant que `endedAt` est vide (durée indéterminée) ou
// pas atteinte ; la lever avant l'heure ramène `endedAt` à l'instant de la levée. Rien n'est à
// purger à l'échéance : l'état se lit en comparant `endedAt` à l'heure courante. Cette table est
// **l'unique source** du blocage de la connexion (le compte ne porte plus aucune colonne
// de blocage) : le hook de session, les contrôles par requête et la liste des employés la lisent
// (`utils/suspensions.ts`, cf. `decisions/employes.md`).
export const employeeSuspensions = pgTable(
  "employee_suspensions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    // Une fiche archivée garde son historique (suppression douce) ; la cascade ne joue que si la
    // fiche est supprimée pour de bon.
    employeeId: text("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    startedAt: timestamp("started_at").notNull().defaultNow(),
    // Fin prévue, puis réelle si la suspension est levée plus tôt. Vide : durée indéterminée,
    // jusqu'à ce qu'elle soit levée.
    endedAt: timestamp("ended_at"),
    ...createdUpdatedTimestamps,
  },
  (table) => [
    index("employee_suspensions_employee_idx").on(
      table.employeeId,
      table.startedAt
    ),
  ]
)

export type EmployeeSuspensionsSqlInfer =
  typeof employeeSuspensions.$inferSelect
export type EmployeeSuspensionsSqlInsert =
  typeof employeeSuspensions.$inferInsert
