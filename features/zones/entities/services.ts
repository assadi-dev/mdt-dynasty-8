import type { Paginated } from "@/core/params"

import type {
  CreateZoneDto,
  DeleteManyZonesDto,
  DeleteManyZonesResult,
  ListZonesDto,
  UpdateZoneDto,
  Zone,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError).
export type ZonesServices = {
  // `zone:read`. Lève NotFound.
  getById(id: string): Promise<Zone>
  // `zone:read`. Page filtrée et triée ; sans argument : première page, défauts.
  collections(query?: ListZonesDto): Promise<Paginated<Zone>>
  // `zone:create`. Lève Conflict si le nom est déjà pris par une autre zone.
  create(dto: CreateZoneDto): Promise<Zone>
  // `zone:update`. Modification partielle. Lève NotFound, et Conflict si le nouveau nom est déjà
  // pris par une autre zone.
  update(id: string, dto: UpdateZoneDto): Promise<Zone>
  // `zone:delete`. Suppression douce. Lève NotFound.
  delete(id: string): Promise<void>
  // `zone:delete`. Suppression douce de plusieurs zones, résultat zone par zone : un identifiant
  // inconnu ou déjà supprimé est en `fail` avec sa raison, sans faire échouer les autres. Ne lève
  // que pour une entrée invalide ou un accès refusé.
  deleteMany(dto: DeleteManyZonesDto): Promise<DeleteManyZonesResult>
}
