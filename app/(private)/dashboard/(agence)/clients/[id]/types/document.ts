import type {
  CreateClientDocument,
  CreateClientDocumentDto,
} from "@/features/client-documents/dto/schema"

// Ce que `createClientDocumentApi` reçoit : l'id du client part dans l'URL, le reste dans le formulaire. Un
// fichier par requête.
export type CreateClientDocumentInput = CreateClientDocumentDto & {
  clientId: string
}

// L'ajout de plusieurs fichiers d'un coup (la fenêtre d'ajout) : une requête par fichier, dans l'ordre.
// `onProgress` est appelé après chaque fichier (« Envoi 3 sur 10… »).
export type CreateClientDocumentsInput = {
  clientId: string
  documents: CreateClientDocument[]
  onProgress?: (done: number, total: number) => void
}

// Le résultat, fichier par fichier, comme celui d'une action multiple de l'API : les rangs (dans l'ordre de la
// demande) des fichiers ajoutés, et pour chaque échec son rang et sa raison (un message pour l'utilisateur). Un
// échec n'arrête pas les fichiers suivants.
export type CreateClientDocumentsResult = {
  success: number[]
  fail: { index: number; reason: string }[]
}

export type RemoveClientDocumentInput = { clientId: string; id: string }
