import type {
  AttachPropertyPhotosDto,
  PropertyPhoto,
  ReorderPropertyPhotosDto,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError). Les photos d'un bien se gèrent avec les
// droits du bien : `property:read` pour les lire, `property:update` pour les changer.
export type PropertyPhotosServices = {
  // `property:read`. Les photos actives, dans l'ordre. Lève NotFound si le bien n'existe pas.
  list(propertyId: string): Promise<PropertyPhoto[]>
  // `property:read`. Les photos actives de plusieurs biens, par id de bien (un bien sans photo a une
  // liste vide). Les biens inconnus n'y figurent pas.
  listMany(propertyIds: string[]): Promise<Record<string, PropertyPhoto[]>>
  // `property:update`. Ajoute des photos à la suite et renvoie la liste. Lève NotFound (bien),
  // BadRequest (média inconnu, couverture qui n'est pas une photo du bien, trop de photos) ou
  // Conflict (média déjà parmi les photos).
  attach(
    propertyId: string,
    dto: AttachPropertyPhotosDto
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
  // `property:update`. Choisit la couverture parmi les photos et renvoie la liste. Lève NotFound.
  setCover(propertyId: string, mediaId: string): Promise<PropertyPhoto[]>
  // `property:update`. Restaure une photo retirée depuis moins de 30 jours, en dernière position.
  // Lève NotFound (jamais retirée, ou supprimée pour de bon), Conflict (média déjà parmi les photos),
  // BadRequest (trop de photos).
  restore(propertyId: string, mediaId: string): Promise<PropertyPhoto[]>
  // `property:delete`. Supprime pour de bon les photos retirées depuis plus de 30 jours et renvoie les
  // ids de leurs médias : la feature `storage` (à venir) en supprimera les fichiers. Pas de
  // planificateur dans le projet : rien ne l'appelle encore.
  purgeExpired(): Promise<string[]>
}
