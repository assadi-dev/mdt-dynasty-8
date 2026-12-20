import type { Paginated } from "@/core/params"

import type {
  CreateDecoratorDto,
  Decorator,
  DecoratorWork,
  DeleteManyDecoratorsDto,
  DeleteManyDecoratorsResult,
  ListCatalogDecoratorsDto,
  ListDecoratorsDto,
  PublicDecorator,
  PublicDecoratorCollection,
  PublicDecoratorDetail,
  ReplaceDecoratorWorksDto,
  UpdateDecoratorDto,
  UpdateDecoratorPhotoDto,
} from "../dto/schema"

// Sauf `collections`, `latest`, `catalogCollections`, `catalogDetail`, `isPublicPhoto` et `isPublicWork`, publics, chaque méthode vérifie d'abord la session et la permission
// (UnauthenticatedError, ForbiddenError), puis valide l'entrée (ValidationError).
export type DecoratorsServices = {
  // **Publique** (sans compte, aucune permission) et **dédiée au catalogue** : la section « Les signatures » de l'accueil.
  // Les `PUBLIC_DECORATORS_MAX` (8) derniers décorateurs inscrits en base, du plus récent au plus ancien, non supprimés,
  // réduits à leur projection publique (`PublicDecorator` : id, nom, style, photo). **Ni téléphone, ni email, ni
  // expérience** : `collections`, publique elle aussi, renvoie la fiche entière. Ne lève jamais d'erreur d'accès : aucune
  // session n'est lue.
  latest(): Promise<PublicDecorator[]>
  // **Publique** (sans compte, aucune permission) et **dédiée au catalogue** : la page `/decorators`. Une page de la même
  // projection publique que `latest` (**ni téléphone, ni email, ni expérience**). Recherche dans le prénom, le nom et le
  // type de décoration **seulement** ; tri par date d'inscription (défaut, les plus récents) ou par nom. Sans argument : première
  // page, taille par défaut, les plus récents. Lève ValidationError (paramètre invalide).
  catalogCollections(
    query?: ListCatalogDecoratorsDto
  ): Promise<PublicDecoratorCollection>
  // **Publique** (sans compte, aucune permission) et **dédiée au catalogue** : la fenêtre d'un décorateur de la page
  // `/decorators`, lue au clic sur sa carte. Un décorateur, en projection `PublicDecoratorDetail` : la projection publique
  // plus **téléphone, email, expérience et temps de création moyen** (les coordonnées sont publiques depuis le 11/11/2026).
  // Lève NotFound — « Décorateur introuvable. » — pour un id qui n'est pas un UUID (sans lecture), inconnu ou supprimé :
  // ces cas ne se distinguent pas.
  catalogDetail(id: string): Promise<PublicDecoratorDetail>
  // **Publique** (sans compte), lue par le back-office : la fiche entière, **coordonnées comprises**. La page publique lit
  // `catalogCollections`, pas celle-ci. Page filtrée et triée ; sans argument : première page, défauts.
  collections(query?: ListDecoratorsDto): Promise<Paginated<Decorator>>
  // `decorator:read`. Lève NotFound.
  getById(id: string): Promise<Decorator>
  // `decorator:create`. La photo (`photoId`, un média déjà envoyé) est facultative ; ce doit être une image.
  create(dto: CreateDecoratorDto): Promise<Decorator>
  // `decorator:update`. Modification partielle, sans la photo. Lève NotFound.
  update(id: string, dto: UpdateDecoratorDto): Promise<Decorator>
  // `decorator:update-photo`. Pose un média déjà envoyé (`photoId`, une image) ou retire la photo (`null`) ;
  // l'ancienne photo est supprimée du stockage. Lève NotFound.
  updatePhoto(id: string, dto: UpdateDecoratorPhotoDto): Promise<Decorator>
  // `decorator:read`. Les réalisations du décorateur, dans l'ordre. Lève NotFound.
  listWorks(id: string): Promise<DecoratorWork[]>
  // `decorator:update-works`. La liste **entière** voulue, dans l'ordre : les images ajoutées (des médias déjà
  // envoyés dans `photos/decorators/works/`, des images de 2 Mo au plus, à personne d'autre), celles retirées
  // — **effacées définitivement** du stockage — et le nouvel ordre. Lève NotFound (décorateur ou média inconnu),
  // BadRequest (média refusé), Conflict (déjà la réalisation d'un autre), BadGateway (le stockage n'a pas tout
  // effacé : les images restantes sont gardées, l'action se rejoue).
  replaceWorks(
    id: string,
    dto: ReplaceDecoratorWorksDto
  ): Promise<DecoratorWork[]>
  // `decorator:delete`. Suppression douce du décorateur ; ses réalisations, elles, sont d'abord **effacées
  // définitivement** du stockage. Lève NotFound, ou BadGateway si une image n'a pas pu être effacée (le décorateur
  // est gardé, l'action se rejoue).
  delete(id: string): Promise<void>
  // `decorator:delete`. Suppression douce de plusieurs décorateurs, résultat décorateur par décorateur : un
  // identifiant inconnu ou déjà supprimé est en `fail` avec sa raison, sans faire échouer les autres. Ne lève
  // que pour une entrée invalide ou un accès refusé.
  deleteMany(dto: DeleteManyDecoratorsDto): Promise<DeleteManyDecoratorsResult>
  // **Publique**, appelée par `medias/` : ce média est-il la photo d'un décorateur ? Il se lit alors sans
  // compte (`GET /api/v1/media`). Un id vide n'est la photo de personne.
  isPublicPhoto(mediaId: string): Promise<boolean>
  // Publique : ce média est-il une réalisation d'un décorateur non supprimé (donc lisible sans compte) ?
  isPublicWork(mediaId: string): Promise<boolean>
}
