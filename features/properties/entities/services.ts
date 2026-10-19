import type { Paginated } from "@/core/params"

import type {
  CreatePropertyDto,
  DeleteManyPropertiesDto,
  DeleteManyPropertiesResult,
  ListPropertiesDto,
  Property,
  UpdatePropertyDto,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError). Les photos d'un bien sont de la feature
// `property-photos` : le bien rendu les porte, mais leur gestion (ajout, retrait, ordre, couverture)
// passe par elle.
export type PropertiesServices = {
  // `property:read`. Lève NotFound.
  getById(id: string): Promise<Property>
  // `property:read`. Page filtrée et triée ; sans argument : première page, défauts.
  collections(query?: ListPropertiesDto): Promise<Paginated<Property>>
  // `property:create`. Crée le bien et ses photos (les médias existent déjà : l'envoi les a créés).
  // Lève BadRequest (type, catégorie ou média inconnu, couverture qui n'est pas une photo).
  // Créer avec des photos demande aussi `property:update` (la feature des photos). Si l'ajout des
  // photos échoue, le bien n'est pas gardé.
  create(dto: CreatePropertyDto): Promise<Property>
  // `property:update`. Modification partielle, hors photos. Revérifie le bien entier (mode, prix,
  // coffre). Lève NotFound ; BadRequest (type ou catégorie inconnus) ; Conflict si l'on met en ligne
  // un bien sans photo.
  update(id: string, dto: UpdatePropertyDto): Promise<Property>
  // `property:delete`. Suppression douce. Lève NotFound.
  delete(id: string): Promise<void>
  // `property:delete`. Suppression douce de plusieurs biens, résultat bien par bien : un identifiant
  // inconnu ou déjà supprimé est en `fail` avec sa raison, sans faire échouer les autres. Ne lève que
  // pour une entrée invalide ou un accès refusé.
  deleteMany(dto: DeleteManyPropertiesDto): Promise<DeleteManyPropertiesResult>
}
