import type { Paginated } from "@/core/params"

import type {
  Client,
  CreateClientDto,
  DeleteManyClientsDto,
  DeleteManyClientsResult,
  ListClientsDto,
  UpdateClientDto,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError).
export type ClientsServices = {
  // `client:read`. Lève NotFound.
  getById(id: string): Promise<Client>
  // `client:read`. Page filtrée et triée ; sans argument : première page, défauts.
  collections(query?: ListClientsDto): Promise<Paginated<Client>>
  // `client:create`.
  create(dto: CreateClientDto): Promise<Client>
  // `client:update`. Modification partielle. Lève NotFound.
  update(id: string, dto: UpdateClientDto): Promise<Client>
  // `client:delete`. Suppression douce. Lève NotFound.
  delete(id: string): Promise<void>
  // `client:delete`. Suppression douce de plusieurs clients, résultat client par client : un
  // identifiant inconnu ou déjà supprimé est en `fail` avec sa raison, sans faire échouer les
  // autres. Ne lève que pour une entrée invalide ou un accès refusé.
  deleteMany(dto: DeleteManyClientsDto): Promise<DeleteManyClientsResult>
}
