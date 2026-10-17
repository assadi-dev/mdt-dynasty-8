import { boolean, pgEnum, pgTable, text } from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"

export const clientGender = pgEnum("client_gender", ["male", "female"])

// Client de l'agence (acheteur ou locataire). Pas de lien avec un compte de connexion : un
// client n'accède pas à l'application. Les ventes et locations qui le référencent restent
// lisibles après sa suppression (suppression douce, `deletedAt`).
export const clients = pgTable("clients", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  lastName: text("last_name").notNull(),
  firstName: text("first_name").notNull(),
  // Facultatif : tous les clients ne laissent pas de numéro.
  phone: text("phone"),
  gender: clientGender("gender").notNull(),
  // Personnage décédé en RP : le client reste dans la base (historique des ventes).
  isDead: boolean("is_dead").notNull().default(false),
  ...timestamps,
})

export type ClientsSqlInfer = typeof clients.$inferSelect
export type ClientsSqlInsert = typeof clients.$inferInsert
