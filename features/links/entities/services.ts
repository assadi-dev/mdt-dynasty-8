import type { Paginated } from "@/core/params"

import type {
  CreateLinkDto,
  DeleteManyLinksDto,
  DeleteManyLinksResult,
  Link,
  LinkFrame,
  ListLinksDto,
  UpdateLinkDto,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError). Un lien visible est un lien public ou
// un lien personnel de l'utilisateur connecté ; un autre répond comme un lien inconnu (NotFound).
// Un lien public (le rendre public, le modifier, le supprimer) exige en plus `link:publish`.
export type LinksServices = {
  // `link:read`. Lève NotFound.
  getById(id: string): Promise<Link>
  // `link:read`. Les liens visibles, les liens publics d'abord ; sans argument : première page.
  collections(query?: ListLinksDto): Promise<Paginated<Link>>
  // `link:create` (+ `link:publish` pour un lien public). L'auteur est l'utilisateur connecté.
  create(dto: CreateLinkDto): Promise<Link>
  // `link:update` (+ `link:publish` pour un lien public, ou pour changer `isPublic`). Modification
  // partielle. Lève NotFound.
  update(id: string, dto: UpdateLinkDto): Promise<Link>
  // `link:delete` (+ `link:publish` pour un lien public). Suppression douce. Lève NotFound.
  delete(id: string): Promise<void>
  // `link:delete`. Suppression douce de plusieurs liens, résultat lien par lien : ses liens
  // personnels ; ses propres liens de l'agence (avec `link:publish`) ; tous les liens de l'agence pour un
  // rôle système. Tout autre lien de l'agence est ignoré et rendu en `fail` avec sa raison, comme un
  // identifiant inconnu ou invisible, sans faire échouer les autres. Ne lève que pour une entrée
  // invalide ou un accès refusé.
  deleteMany(dto: DeleteManyLinksDto): Promise<DeleteManyLinksResult>
  // `link:read`. Le lien peut-il s'afficher dans le navigateur intégré ? Lève NotFound.
  frame(id: string): Promise<LinkFrame>
}
