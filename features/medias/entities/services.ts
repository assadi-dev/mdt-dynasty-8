import type {
  CreateMediaDto,
  DeleteManyMediasByKeysDto,
  DeleteManyMediasByKeysResult,
  DeleteManyMediasDto,
  DeleteManyMediasResult,
  Media,
} from "../dto/schema"

// Un service **transverse**, comme `storage` : les autres features l'appellent pour enregistrer et retrouver
// les fichiers qu'elles rattachent à leurs entités (`employees.photoId`, les photos d'un bien). Il n'a pas de
// ressource RBAC : le droit de rattacher ou de retirer un fichier se contrôle dans la feature qui l'appelle
// (`property:update`…). Chaque méthode exige une session (UnauthenticatedError), puis valide l'entrée
// (ValidationError). Un média ne porte que ses métadonnées : l'adresse du fichier se demande à `storage`.
export type MediasServices = {
  // Enregistre un fichier déjà écrit dans le stockage (`StorageServices.put`) sous la clé donnée. La clé est
  // unique à vie, même après une suppression : Conflict si elle est déjà prise.
  create(dto: CreateMediaDto): Promise<Media>
  // Lève NotFound.
  getById(id: string): Promise<Media>
  // Lève NotFound.
  getByKey(key: string): Promise<Media>
  // Retire le fichier du stockage, puis supprime la ligne (suppression douce). Lève NotFound. Si le stockage
  // refuse, la ligne reste (BadGateway / ServiceUnavailable) : l'appel se rejoue, retirer deux fois un objet
  // n'est pas une erreur.
  delete(id: string): Promise<void>
  // Même chose pour plusieurs fichiers, résultat fichier par fichier : un identifiant inconnu ou déjà
  // supprimé, ou un fichier que le stockage refuse (la ligne reste alors), est en `fail` avec sa raison, sans
  // faire échouer les autres. Ne lève que pour une entrée invalide ou un accès refusé.
  deleteMany(dto: DeleteManyMediasDto): Promise<DeleteManyMediasResult>
  // Comme `delete`, à partir de la clé du fichier (celle que l'appelant connaît après un envoi). Lève
  // NotFound.
  deleteByKey(key: string): Promise<void>
  // Comme `deleteMany`, à partir des clés : `success` et chaque `fail.id` sont des **clés**, dans l'ordre de
  // la demande. Une clé inconnue ou déjà supprimée est en `fail` (« Fichier introuvable. »).
  deleteManyByKeys(
    dto: DeleteManyMediasByKeysDto
  ): Promise<DeleteManyMediasByKeysResult>
}
