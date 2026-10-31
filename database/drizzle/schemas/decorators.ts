import { pgTable, text } from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"
import { medias } from "./medias"

// Décorateur d'intérieur avec qui l'agence travaille. Pas de compte de connexion : il n'accède pas à
// l'application. La liste est publique (page des décorateurs du catalogue). Seuls le prénom et le nom
// sont obligatoires : la V1 a des fiches sans téléphone ni email.
export const decorators = pgTable("decorators", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone"),
  // Adresse du jeu (`…@mail.fb`), en minuscules.
  email: text("email"),
  // Texte libre : « Amateur ».
  experience: text("experience"),
  // Texte libre : « Quelques heures / Jours ».
  averageCreationTime: text("average_creation_time"),
  // Texte libre : styles, types de biens ou d'événements.
  decorationType: text("decoration_type"),
  // Photo 3:4 (facultative) : un fichier de la table `medias`. Retirer le média délie la photo.
  photoId: text("photo_id").references(() => medias.id, {
    onDelete: "set null",
  }),
  ...timestamps,
})

export type DecoratorsSqlInfer = typeof decorators.$inferSelect
export type DecoratorsSqlInsert = typeof decorators.$inferInsert
