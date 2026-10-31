import type {
  CreateMediaDto,
  DeleteManyMediasByKeysDto,
  DeleteManyMediasByKeysResult,
  DeleteManyMediasDto,
  DeleteManyMediasResult,
  Media,
  MediaFile,
} from "../dto/schema"

// Un service **transverse**, comme `storage` : les autres features l'appellent pour enregistrer et retrouver
// les fichiers qu'elles rattachent à leurs entités (`employees.photoId`, les photos d'un bien). Il n'a pas de
// ressource RBAC : le droit de rattacher ou de retirer un fichier se contrôle dans la feature qui l'appelle
// (`property:update`…). Chaque méthode exige une session (UnauthenticatedError), puis valide l'entrée
// (ValidationError) — sauf `getFileByKey`, qui sert sans compte les médias publics. Un média ne porte que ses métadonnées : l'adresse du fichier se demande à `storage`.
export type MediasServices = {
  // Enregistre un fichier déjà écrit dans le stockage (`StorageServices.put`) sous la clé donnée. La clé est
  // unique à vie, même après une suppression : Conflict si elle est déjà prise.
  create(dto: CreateMediaDto): Promise<Media>
  // Lève NotFound.
  getById(id: string): Promise<Media>
  // Lève NotFound.
  getByKey(key: string): Promise<Media>
  // Lit le fichier d'un média à partir de sa clé, **en flux** : retrouve la ligne `medias` (le type à annoncer,
  // le nom), puis lit l'objet dans le stockage (`StorageServices.read`). `range` est l'en-tête `Range` du client,
  // tel quel (« bytes=0-1023 ») : un fichier lu par morceaux, vidéo comprise, ne passe jamais entier par la
  // mémoire. Un en-tête que l'on ne sait pas lire est ignoré, comme le veut HTTP : le fichier est alors servi en
  // entier. `signal` coupe la lecture quand le client se déconnecte. **Aucune permission** : avec une session, tout
  // média se lit ; **sans compte, seuls les médias publics** (une photo active d'un bien en ligne ou la photo d'un
  // décorateur, ce que le catalogue affiche) : tout autre fichier, comme une clé inconnue, lève UnauthenticatedError (rien n'indique si
  // la clé existe). Lève NotFound (aucun média de cette clé pour un employé connecté, ou son fichier est absent du
  // stockage), RangeNotSatisfiable (416).
  getFileByKey(
    dto: { key: string; range?: string | null },
    signal?: AbortSignal
  ): Promise<MediaFile>
  // Les suppressions n'agissent que sur la table `medias` (suppression douce) : elles ne savent rien du
  // fichier du stockage, ne le lisent ni ne le retirent. C'est l'appelant qui le retire
  // (`StorageServices.remove` / `removeMany`) ; sans cela l'objet reste sur S3 sans ligne pour le retrouver.
  // Supprime la ligne. Lève NotFound si le média n'existe pas ou est déjà supprimé.
  delete(id: string): Promise<void>
  // Même chose pour plusieurs médias, résultat média par média : un identifiant inconnu ou déjà supprimé est
  // en `fail` (« Fichier introuvable. »), sans faire échouer les autres. Ne lève que pour une entrée invalide
  // ou un accès refusé.
  deleteMany(dto: DeleteManyMediasDto): Promise<DeleteManyMediasResult>
  // Comme `delete`, à partir de la clé du fichier (celle que l'appelant connaît après un envoi). Lève
  // NotFound.
  deleteByKey(key: string): Promise<void>
  // Comme `deleteMany`, à partir des clés : `success` et chaque `fail.id` sont des **clés**, dans l'ordre de
  // la demande.
  deleteManyByKeys(
    dto: DeleteManyMediasByKeysDto
  ): Promise<DeleteManyMediasByKeysResult>
  // Les deux suivantes touchent au stockage, à la différence des quatre précédentes : elles vérifient que le
  // fichier existe dans le stockage (`StorageServices.exists` / `existsMany`), le retirent (`remove` /
  // `removeMany`), **puis seulement** suppriment la ligne. Si le stockage refuse ou ne répond pas, la ligne
  // reste et l'appel se rejoue. Seul un fichier **enregistré** (un média non supprimé) peut être retiré par cette
  // voie : la clé ne désigne pas un objet quelconque du bucket. Un fichier absent du stockage n'est pas retiré
  // en silence : la ligne reste, c'est une erreur (pour nettoyer une ligne orpheline, `deleteByKey`).
  // Retire le fichier de cette clé puis sa ligne. Lève NotFound si aucun média n'a cette clé, ou si son
  // fichier n'existe pas dans le stockage (BadGateway / ServiceUnavailable si le stockage ne répond pas).
  deleteWithFileByKey(key: string): Promise<void>
  // Même chose pour plusieurs clés, résultat média par média (`success` et `fail.id` sont des **clés**, dans
  // l'ordre de la demande) : une clé sans média, un fichier absent du stockage ou que le stockage refuse de
  // retirer est en `fail` avec sa raison, sans faire échouer les autres. Ne lève que pour une entrée
  // invalide, un accès refusé, ou un stockage qui ne répond pas à la vérification (rien n'est alors changé).
  deleteManyWithFilesByKeys(
    dto: DeleteManyMediasByKeysDto
  ): Promise<DeleteManyMediasByKeysResult>
}
