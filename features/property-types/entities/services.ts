import type { Paginated } from "@/core/params"

import type {
  CreatePropertyTypeDto,
  DeleteManyPropertyTypesDto,
  DeleteManyPropertyTypesResult,
  ListPropertyTypesDto,
  PropertyType,
  PublicPropertyType,
  UpdatePropertyTypeDto,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError) ; `seedDefaults` (le seed tourne sans
// session) et `visible` (publique) sont les seules exceptions.
export type PropertyTypesServices = {
  // **Publique** (sans compte) : le filtre « Type » de la Galerie du catalogue. Les types visibles
  // seulement (`isVisible`), non supprimés, dans l'ordre d'affichage (position, puis nom), réduits
  // à leur identifiant et leur nom. Jamais d'erreur d'accès : aucune session n'est lue.
  visible(): Promise<PublicPropertyType[]>
  // `property-type:read`. Lève NotFound.
  getById(id: string): Promise<PropertyType>
  // `property-type:read`. Page filtrée et triée ; sans argument : première page, défauts.
  collections(query?: ListPropertyTypesDto): Promise<Paginated<PropertyType>>
  // `property-type:create`. Sans position, le type passe en dernier. Lève Conflict si le nom
  // est déjà pris par un autre type.
  create(dto: CreatePropertyTypeDto): Promise<PropertyType>
  // `property-type:update`. Modification partielle. Lève NotFound, et Conflict si le nouveau
  // nom est déjà pris par un autre type.
  update(id: string, dto: UpdatePropertyTypeDto): Promise<PropertyType>
  // `property-type:delete`. Suppression douce. Lève NotFound.
  delete(id: string): Promise<void>
  // `property-type:delete`. Suppression douce de plusieurs types, résultat type par type : un
  // identifiant inconnu ou déjà supprimé est en `fail` avec sa raison, sans faire échouer les
  // autres. Ne lève que pour une entrée invalide ou un accès refusé.
  deleteMany(
    dto: DeleteManyPropertyTypesDto
  ): Promise<DeleteManyPropertyTypesResult>
  // Seed, sans contrôle de permission. Idempotent : crée les types par défaut si la table n'a
  // jamais été remplie et renvoie ceux créés ; sinon ne touche à rien et renvoie `[]`.
  seedDefaults(): Promise<PropertyType[]>
}
