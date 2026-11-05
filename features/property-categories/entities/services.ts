import type { Paginated } from "@/core/params"

import type {
  CreatePropertyCategoryDto,
  DeleteManyPropertyCategoriesDto,
  DeleteManyPropertyCategoriesResult,
  ListPropertyCategoriesDto,
  ManyPropertyCategoriesResult,
  PropertyCategory,
  PropertyCategorySeedFile,
  SetVisibilityManyPropertyCategoriesDto,
  UpdatePropertyCategoryDto,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError).
export type PropertyCategoriesServices = {
  // `property-category:read`. Lève NotFound.
  getById(id: string): Promise<PropertyCategory>
  // `property-category:read`. Page filtrée et triée ; sans argument : première page, défauts.
  collections(
    query?: ListPropertyCategoriesDto
  ): Promise<Paginated<PropertyCategory>>
  // `property-category:create`. Lève Conflict si le nom est déjà pris par une autre catégorie.
  create(dto: CreatePropertyCategoryDto): Promise<PropertyCategory>
  // `property-category:update`. Modification partielle. Lève NotFound, et Conflict si le
  // nouveau nom est déjà pris par une autre catégorie.
  update(id: string, dto: UpdatePropertyCategoryDto): Promise<PropertyCategory>
  // `property-category:delete`. Suppression douce. Lève NotFound.
  delete(id: string): Promise<void>
  // `property-category:delete`. Suppression douce de plusieurs catégories, résultat catégorie
  // par catégorie : un identifiant inconnu ou déjà supprimé est en `fail` avec sa raison, sans
  // faire échouer les autres. Ne lève que pour une entrée invalide ou un accès refusé.
  deleteMany(
    dto: DeleteManyPropertyCategoriesDto
  ): Promise<DeleteManyPropertyCategoriesResult>
  // `property-category:update`. Rend plusieurs catégories visibles dans le catalogue (`isVisible: true`) ou les
  // masque (`false`), en une requête. Résultat catégorie par catégorie : un identifiant inconnu ou supprimé est en
  // `fail` avec sa raison, sans faire échouer les autres. Ne lève que pour une entrée invalide ou un accès refusé.
  setVisibilityMany(
    dto: SetVisibilityManyPropertyCategoriesDto
  ): Promise<ManyPropertyCategoriesResult>
  // Seed, sans contrôle de permission (il tourne sans session). Complète la table : crée une catégorie pour chaque
  // entrée du fichier d'amorçage (`[{ name, is_visible }]`) dont le nom n'existe pas encore (casse ignorée,
  // **catégories supprimées comprises**, doublons du fichier retirés) et renvoie celles créées ; ne modifie, ne rend
  // visible et ne ressuscite jamais une catégorie existante. `[]` quand tout y est déjà. Lève ValidationError si le
  // fichier n'a pas la bonne forme.
  seedDefaults(file: PropertyCategorySeedFile): Promise<PropertyCategory[]>
}
