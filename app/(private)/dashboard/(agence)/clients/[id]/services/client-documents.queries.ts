import type { ListClientDocumentsDto } from "@/features/client-documents/dto/schema"

// Clés de lecture des documents d'un client. Une racine à part (et non sous `CLIENTS.detail`) : modifier le
// client n'a aucune raison de recharger ses documents, comme ses contrats. `collection` est le préfixe de toutes
// les pages ; chaque page a sa clé `page(clientId, query)`, qui porte le DTO de liste (objet).
const root = (clientId: string) => ["client-documents", clientId] as const

export const CLIENT_DOCUMENTS = {
  collection: root,
  page: (clientId: string, query: ListClientDocumentsDto) =>
    [...root(clientId), query] as const,
} as const
