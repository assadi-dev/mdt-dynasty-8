import { index, pgTable, text } from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"
import { clients } from "./clients"
import { medias } from "./medias"

// Les documents d'un client (la vue Documents de sa fiche) : un titre posé sur un fichier de la table
// `medias` (le fichier lui-même est sur S3, ici ses métadonnées). Un document = un média, jamais deux
// documents sur le même fichier (`media_id` unique). Suppression douce (`deletedAt`), comme le média.
//  - `client_id` : `restrict`, comme les transactions. Un client ne se supprime qu'en douce (`deletedAt`),
//    ses documents restent en base.
//  - `media_id` : `restrict` aussi, un document ne perd jamais son fichier sans qu'on le décide.
export const clientDocuments = pgTable(
  "client_documents",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    clientId: text("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    mediaId: text("media_id")
      .notNull()
      .unique()
      .references(() => medias.id, { onDelete: "restrict" }),
    // Le nom que l'agence donne au document (« Mandat de perquisition ») ; le nom du fichier envoyé reste sur
    // le média (`originalName`).
    title: text("title").notNull(),
    // Une précision facultative sur le document (« Signé le 12/10, original chez le notaire ») ; null = aucune.
    description: text("description"),
    ...timestamps,
  },
  (table) => [
    // La fiche liste les documents d'un client, du plus récent au plus ancien ; la vue des compteurs les compte.
    index("client_documents_client_idx").on(table.clientId, table.createdAt),
  ]
)

export type ClientDocumentsSqlInfer = typeof clientDocuments.$inferSelect
export type ClientDocumentsSqlInsert = typeof clientDocuments.$inferInsert
