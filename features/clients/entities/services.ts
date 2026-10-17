import type { Paginated } from "@/core/params"

import type {
  Client,
  CreateClientDto,
  DeleteManyClientsDto,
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
  // `client:delete`. Suppression douce de plusieurs clients ; un identifiant inconnu ou déjà
  // supprimé est ignoré. `deletedCount` = clients réellement supprimés.
  deleteMany(dto: DeleteManyClientsDto): Promise<{ deletedCount: number }>
}
