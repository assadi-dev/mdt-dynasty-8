import { bigint, pgTable, text } from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"

// Table unique des fichiers (images, documents…) de toute l'app. Une entité qui a besoin
// d'un fichier garde une clé étrangère vers `medias.id` (ex. `employees.photoId`) au lieu
// d'avoir sa propre table. Le fichier lui-même est dans le stockage S3 ; ici, ses métadonnées.
export const medias = pgTable("medias", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  // Nom du fichier tel qu'il a été envoyé (affichage, téléchargement).
  originalName: text("original_name").notNull(),
  // Taille en octets.
  size: bigint("size", { mode: "number" }).notNull(),
  // Type MIME (« image/jpeg »).
  mimetype: text("mimetype").notNull(),
  // Extension sans point, en minuscules (« jpg »).
  extension: text("extension").notNull(),
  // Clé de l'objet dans le stockage S3, jamais l'URL : celle-ci se signe à la lecture.
  key: text("key").notNull().unique(),
  ...timestamps,
})

export type MediasSqlInfer = typeof medias.$inferSelect
export type MediasSqlInsert = typeof medias.$inferInsert
