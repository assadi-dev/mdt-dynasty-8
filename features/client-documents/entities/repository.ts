import type {
  ClientDocumentsSqlInfer,
  ClientDocumentsSqlInsert,
  MediasSqlInfer,
} from "@/db/schemas"

import type { ListClientDocumentsQuery } from "../dto/schema"

// Un document et le média (le fichier) qu'il porte. Les lectures n'en rendent que les lignes non supprimées,
// document et média.
export type ClientDocumentRow = {
  document: ClientDocumentsSqlInfer
  media: MediasSqlInfer
}

export interface IClientDocumentsReadRepository {
  // Une page filtrée et triée des documents d'**un** client, et le nombre total de lignes qui correspondent à la
  // recherche.
  findPage(
    clientId: string,
    query: ListClientDocumentsQuery
  ): Promise<{ rows: ClientDocumentRow[]; total: number }>
  // null si le document n'existe pas, est supprimé, ou n'est pas celui de ce client.
  findById(clientId: string, id: string): Promise<ClientDocumentRow | null>
}

export interface IClientDocumentsWriteRepository {
  create(data: ClientDocumentsSqlInsert): Promise<ClientDocumentsSqlInfer>
  // Suppression douce. false si le document n'existe pas (ou plus), ou n'est pas celui de ce client.
  delete(clientId: string, id: string): Promise<boolean>
}
