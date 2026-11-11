import type { Paginated } from "@/core/params"

import type {
  ClientDocument,
  CreateClientDocumentDto,
  ListClientDocumentsDto,
} from "../dto/schema"

// Les documents d'un client (la vue Documents de sa fiche). Chaque méthode vérifie d'abord la session et la
// permission (UnauthenticatedError, ForbiddenError), puis valide l'entrée (ValidationError).
export type ClientDocumentsServices = {
  // `client:read`. Une page des documents du client, récents d'abord par défaut ; sans argument : première
  // page, défauts. Un client inconnu rend une page vide (sa fiche se lit par `ClientsServices.getById`).
  collections(
    clientId: string,
    query?: ListClientDocumentsDto
  ): Promise<Paginated<ClientDocument>>
  // `client:update-documents`. Envoie le fichier sur S3, l'enregistre dans `medias` puis le rattache au client.
  // Lève NotFound (client inconnu) ; un échec après l'envoi retire le fichier du stockage.
  create(
    clientId: string,
    dto: CreateClientDocumentDto
  ): Promise<ClientDocument>
  // `client:update-documents`. Retire le fichier du stockage et supprime le document (suppression douce). Lève
  // NotFound si le document n'existe pas ou n'est pas celui de ce client.
  delete(clientId: string, id: string): Promise<void>
}
