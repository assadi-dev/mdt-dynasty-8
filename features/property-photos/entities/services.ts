import type {
  AttachPropertyPhotosDto,
  PropertyPhoto,
  ReorderPropertyPhotosDto,
  ReplacePropertyPhotosDto,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError). Les photos d'un bien se gèrent avec les
// droits du bien : `property:read` pour les lire, `property:update` pour les changer.
export type PropertyPhotosServices = {
  // `property:read`. Les photos actives, dans l'ordre, chacune avec son adresse (`url` : `/api/v1/media?key=`).
  // Lève NotFound si le bien n'existe pas.
  list(propertyId: string): Promise<PropertyPhoto[]>
  // `property:read`. Les photos actives de plusieurs biens, par id de bien (un bien sans photo a une
  // liste vide). Les biens inconnus n'y figurent pas. Chaque photo porte son `url` : l'adresse est une simple
  // chaîne, une page de biens n'a aucun appel au stockage à faire.
  listMany(propertyIds: string[]): Promise<Record<string, PropertyPhoto[]>>
  // `property:read`. L'adresse de la couverture (la photo de rang 1) de plusieurs biens, par id de bien (une
  // seule requête, adresses calculées sans appel au stockage). Un bien sans photo n'y figure pas. Pour une liste
  // de choix qui montre une vignette par bien.
  coverUrls(propertyIds: string[]): Promise<Record<string, string>>
  // **Sans contrôle** : ni session ni permission, c'est l'appelant qui décide (comme `StorageServices`). Comme
  // `coverUrls`, pour une feature qui montre des biens sous ses propres droits : la Galerie, publique ou sous
  // `manage-catalog:read`. Aucune route ne l'expose ; l'appelant public ne lui passe que des biens en ligne.
  uncheckedCoverUrls(propertyIds: string[]): Promise<Record<string, string>>
  // **Sans contrôle** : ni session ni permission, et le bien n'est pas revérifié (c'est l'appelant qui décide, comme
  // `uncheckedCoverUrls`). Les photos actives d'un bien, dans l'ordre (la première est la couverture), chacune avec son
  // `url`. Pour la fiche publique d'un bien (`PropertiesServices.catalogDetail`), qui a déjà vérifié qu'il est catalogué.
  // Aucune route ne l'expose. Un bien inconnu, ou sans photo, rend une liste vide.
  uncheckedList(propertyId: string): Promise<PropertyPhoto[]>
  // **Public** : ni session ni permission, comme `AccountsServices.hasAdminAccount`. Ce média est-il une photo
  // active d'un bien en ligne, donc affichée par le catalogue public ? `MediasServices.getFileByKey` s'en sert
  // pour servir ce fichier sans compte. Ne rend qu'un booléen (rien du bien) ; un identifiant vide est faux.
  isPublic(mediaId: string): Promise<boolean>
  // `property:update`. Ajoute des photos à la suite et renvoie la liste. Lève NotFound (bien),
  // BadRequest (média inconnu, trop de photos) ou Conflict (média déjà parmi les photos).
  attach(
    propertyId: string,
    dto: AttachPropertyPhotosDto
  ): Promise<PropertyPhoto[]>
  // `property:update`. Pose les photos du bien en une fois : la liste entière, dans l'ordre (la première est la
  // couverture). Ce qui n'y figure plus est retiré (suppression douce, restaurable 30 jours), les nouveaux
  // médias sont ajoutés, les autres changent de rang ; une seule transaction. Renvoie la liste. Lève NotFound
  // (bien), BadRequest (média inconnu ; au moins une photo, 30 au plus).
  replace(
    propertyId: string,
    dto: ReplacePropertyPhotosDto
  ): Promise<PropertyPhoto[]>
  // `property:update`. Retire la photo (suppression douce, restaurable 30 jours). Si c'était la
  // couverture, la photo suivante la devient. Lève NotFound ; Conflict si c'est la dernière photo d'un
  // bien en ligne.
  remove(propertyId: string, mediaId: string): Promise<void>
  // `property:update`. Pose l'ordre et renvoie la liste. Lève BadRequest si l'ordre ne reprend pas
  // exactement les photos du bien.
  reorder(
    propertyId: string,
    dto: ReorderPropertyPhotosDto
  ): Promise<PropertyPhoto[]>
  // `property:update`. Choisit la couverture parmi les photos : elle passe en première position, les
  // autres gardent leur ordre. Renvoie la liste. Lève NotFound.
  setCover(propertyId: string, mediaId: string): Promise<PropertyPhoto[]>
  // `property:update`. Restaure une photo retirée depuis moins de 30 jours, en dernière position.
  // Lève NotFound (jamais retirée, ou retirée depuis plus de 30 jours), Conflict (média déjà parmi les photos),
  // BadRequest (trop de photos).
  restore(propertyId: string, mediaId: string): Promise<PropertyPhoto[]>
}
