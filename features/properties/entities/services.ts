import type { Paginated } from "@/core/params"

import type {
  CatalogPropertyCollection,
  CatalogPropertyDetail,
  CatalogSimilarProperties,
  CreatePropertyDto,
  DeleteManyPropertiesDto,
  DeleteManyPropertiesResult,
  ListCatalogPropertiesDto,
  ListPropertiesDto,
  ManyPropertiesResult,
  Property,
  PropertyOptionGroup,
  SetAvailableManyPropertiesDto,
  SetOnlineManyPropertiesDto,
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
  // `available-properties:read`. Comme `collections`, sous une autre permission, et sans filtre `isOnline`
  // (ignoré) : la liste de la page « Biens disponibles », qui rend tous les biens, disponibles ou non,
  // en ligne ou non.
  availableCollections(query?: ListPropertiesDto): Promise<Paginated<Property>>
  // **Publique** (ni session ni permission, comme `GalleryServicesImpl.collections`) : le catalogue public
  // (`/properties`). Les seuls biens catalogués — en ligne, non supprimés, avec au moins une photo —, en projection
  // publique (id, nom, état, couverture : aucun prix, aucune adresse, aucun état interne), paginés, filtrés et triés
  // (`createdAt` ou `name`), avec le nombre de biens disponibles parmi les résultats (`availableTotal`). Lève
  // ValidationError (paramètre invalide).
  catalogCollections(
    query?: ListCatalogPropertiesDto
  ): Promise<CatalogPropertyCollection>
  // **Publique** (ni session ni permission, comme `catalogCollections`) : la fiche publique d'un bien (`/properties/[id]`).
  // Le seul bien catalogué — en ligne, non supprimé, avec au moins une photo active (la même règle SQL) —, en projection
  // publique (`CatalogPropertyDetail` : nom, accroche, description, état, noms du type et de la catégorie, photos
  // ordonnées, vue de la carte, prix du mode de commercialisation ; ni adresse, ni coffre, ni état interne). Lève
  // NotFound pour un id mal formé (pas un UUID), inconnu, supprimé, hors ligne ou sans photo : ces cas ne se
  // distinguent pas.
  catalogDetail(id: string): Promise<CatalogPropertyDetail>
  // **Publique** (ni session ni permission, comme `catalogDetail`) : les biens similaires d'un bien, pour la section « Biens
  // similaires » de sa fiche. **5 au plus** (`CATALOG_SIMILAR_LIMIT` : la fiche en montre 4), en projection publique
  // (`CatalogProperty` : id, nom, état, couverture ; aucun prix). Critère : les biens catalogués — en ligne, non supprimés,
  // avec une photo active, **disponibles ou non** — qui ont **la même catégorie ou le même type** que le bien ; jamais le
  // bien lui-même, sans doublon ; les plus proches d'abord (catégorie et type communs), puis les plus récents. Liste vide si
  // aucun bien ne correspond. Lève NotFound pour le bien lui-même quand il n'est pas lisible (id mal formé, inconnu,
  // supprimé, hors ligne ou sans photo : la même erreur que `catalogDetail`).
  catalogSimilar(id: string): Promise<CatalogSimilarProperties>
  // `property:read`. La liste de choix du formulaire d'une location / vente : les biens **en ligne** (disponibles ou
  // non : `isAvailable` le dit), groupés par type de propriété dans l'ordre d'affichage des types
  // (`position`), chaque groupe dans l'ordre de création des biens. Sans pagination, avec de quoi
  // choisir et chiffrer (mode, loyer, prix de vente) et l'adresse signée de la couverture.
  options(): Promise<PropertyOptionGroup[]>
  // `property:create`. Crée le bien et ses photos (les médias existent déjà : l'envoi les a créés).
  // Lève BadRequest (type, catégorie ou média inconnu).
  // Créer avec des photos demande aussi `property:update` (la feature des photos). Si l'ajout des
  // photos échoue, le bien n'est pas gardé.
  create(dto: CreatePropertyDto): Promise<Property>
  // `property:update` ; quand seul `isAvailable` change : `property:update-availability`,
  // `available-properties:update-availability` ou `property:update`.
  // Modification partielle. Revérifie le bien entier (mode, prix, coffre). `photos`,
  // s'il est envoyé, est la liste entière des photos voulues, dans l'ordre : elles sont posées avant le
  // reste (voir `PropertyPhotosServices.replace`) ; absent, les photos ne bougent pas. Lève NotFound ;
  // BadRequest (type ou catégorie inconnus, média inconnu) ; Conflict si l'on met en ligne un bien sans
  // photo.
  update(id: string, dto: UpdatePropertyDto): Promise<Property>
  // `property:delete`. Suppression douce. Lève NotFound.
  delete(id: string): Promise<void>
  // `property:delete`. Suppression douce de plusieurs biens, résultat bien par bien : un identifiant
  // inconnu ou déjà supprimé est en `fail` avec sa raison, sans faire échouer les autres. Ne lève que
  // pour une entrée invalide ou un accès refusé.
  deleteMany(dto: DeleteManyPropertiesDto): Promise<DeleteManyPropertiesResult>
  // `property:update-availability`, `available-properties:update-availability` ou `property:update`. Rend plusieurs biens
  // disponibles ou indisponibles, résultat bien par bien : un
  // identifiant inconnu ou supprimé est en `fail` avec sa raison, sans faire échouer les autres. Ne lève que
  // pour une entrée invalide ou un accès refusé.
  setAvailableMany(
    dto: SetAvailableManyPropertiesDto
  ): Promise<ManyPropertiesResult>
  // `property:update`. Met plusieurs biens en ligne ou les retire du catalogue, bien par bien. Un bien sans
  // photo ne peut pas être mis en ligne (même règle que `update`) : il est en `fail`, les autres passent.
  // Un bien déjà en ligne reste un succès.
  setOnlineMany(dto: SetOnlineManyPropertiesDto): Promise<ManyPropertiesResult>
}
