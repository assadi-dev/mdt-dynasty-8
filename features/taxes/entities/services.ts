import type { Paginated } from "@/core/params"

import type {
  CreateTaxDto,
  DeleteManyTaxesDto,
  DeleteManyTaxesResult,
  ListTaxesDto,
  Tax,
  UpdateTaxDto,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError).
export type TaxesServices = {
  // `tax:read`. Lève NotFound.
  getById(id: string): Promise<Tax>
  // `tax:read`. Page filtrée et triée ; sans argument : première page, défauts.
  collections(query?: ListTaxesDto): Promise<Paginated<Tax>>
  // `tax:create`. Lève Conflict si le nom est déjà pris par une autre taxe.
  create(dto: CreateTaxDto): Promise<Tax>
  // `tax:update`. Modification partielle. Lève NotFound, et Conflict si le nouveau nom est déjà
  // pris par une autre taxe.
  update(id: string, dto: UpdateTaxDto): Promise<Tax>
  // `tax:delete`. Suppression douce. Lève NotFound.
  delete(id: string): Promise<void>
  // `tax:delete`. Suppression douce de plusieurs taxes, résultat taxe par taxe : un identifiant
  // inconnu ou déjà supprimé est en `fail` avec sa raison, sans faire échouer les autres. Ne lève
  // que pour une entrée invalide ou un accès refusé.
  deleteMany(dto: DeleteManyTaxesDto): Promise<DeleteManyTaxesResult>
}
