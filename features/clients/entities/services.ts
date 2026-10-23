import type { Paginated } from "@/core/params"

import type {
  Client,
  CreateClientDto,
  DeclareDeathManyClientsDto,
  DeleteManyClientsDto,
  DeleteManyClientsResult,
  ListClientsDto,
  ManyClientsResult,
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
  // `client:update`. Déclare le décès de plusieurs clients (`isDead: true`) ou le retire
  // (`false`), résultat client par client : un identifiant inconnu ou supprimé est en `fail`
  // avec sa raison, sans faire échouer les autres ; un client déjà dans l'état demandé est en
  // `success`. Ne lève que pour une entrée invalide ou un accès refusé.
  declareDeathMany(dto: DeclareDeathManyClientsDto): Promise<ManyClientsResult>
}
