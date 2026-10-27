import type { Paginated } from "@/core/params"

import type {
  CreateSaleLocationDto,
  DeleteManySaleLocationsDto,
  DeleteManySaleLocationsResult,
  ListClientSaleLocationsDto,
  ListSaleLocationsDto,
  SaleLocation,
  UpdateSaleLocationDto,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError).
export type SaleLocationsServices = {
  // `sale-location:read`. Lève NotFound.
  getById(id: string): Promise<SaleLocation>
  // `sale-location:read`. Page filtrée et triée ; sans argument : première page, défauts.
  collections(query?: ListSaleLocationsDto): Promise<Paginated<SaleLocation>>
  // `sale-location:read`. Les transactions d'un client (la fiche client), avec la recherche, les filtres, le
  // tri et la pagination de `collections` ; `clientId` n'est pas un paramètre de la query, c'est le premier
  // argument (il l'emporte sur toute valeur de la query). `total` est le nombre de transactions du client qui
  // correspondent à la recherche et aux filtres ; sans eux, c'est le nombre de contrats du client (une page de
  // taille 1 suffit à le lire). Les transactions d'un client supprimé en douce restent lisibles ; un client
  // inconnu ou sans transaction rend une page vide (le client lui-même se lit par `clients/`). Lève
  // ValidationError sur un identifiant vide.
  collectionsByClient(
    clientId: string,
    query?: ListClientSaleLocationsDto
  ): Promise<Paginated<SaleLocation>>
  // `sale-location:create`. Le vendeur est l'employé connecté (NotFound sans fiche employé). Relit le
  // client, le bien, le type et les taxes cochées par leurs services : leurs permissions de lecture sont
  // donc exigées aussi (`client:read`, `property:read`, `transaction-type:read`, `tax:read` si des taxes
  // sont cochées). Lève BadRequest si l'un d'eux est introuvable, si le bien n'est pas disponible ou ne
  // se commercialise pas ainsi (un bien en location seule avec un type de vente). Le prix de base est
  // celui du bien (ou `basePrice`, négocié) ; la marge et les taxes sont copiées, le total **recalculé**.
  create(dto: CreateSaleLocationDto): Promise<SaleLocation>
  // `sale-location:update`. Modification partielle du statut, des clés et de la facture. Lève NotFound.
  update(id: string, dto: UpdateSaleLocationDto): Promise<SaleLocation>
  // `sale-location:delete`. Suppression douce. Lève NotFound.
  delete(id: string): Promise<void>
  // `sale-location:delete`. Suppression douce de plusieurs transactions, résultat transaction par
  // transaction : un identifiant inconnu ou déjà supprimé est en `fail` avec sa raison, sans faire échouer
  // les autres. Ne lève que pour une entrée invalide ou un accès refusé.
  deleteMany(
    dto: DeleteManySaleLocationsDto
  ): Promise<DeleteManySaleLocationsResult>
}
