import type {
  ClearBucketDto,
  ClearBucketResult,
  DeleteBucketDto,
  ExistsManyKeysDto,
  ExistsManyResult,
  PresignDto,
  PresignedUrl,
  PutManyDto,
  PutManyResult,
  PutObjectDto,
  ReadObjectDto,
  RemoveManyKeysDto,
  RemoveManyResult,
  StoredFile,
  StoredObject,
} from "../dto/schema"

// Le service de stockage S3 : un service **transverse**, appelé par les autres features (les photos d'un
// bien, la fiche d'un employé), jamais par l'interface. Comme `audit`, il n'a pas de ressource RBAC et ne
// vérifie aucune permission : c'est la feature qui l'appelle qui contrôle les droits de son utilisateur
// (`property:update`…) avant de lui demander une adresse ou d'écrire un fichier. Aucune route ne l'expose.
//
// Toutes les méthodes travaillent dans le bucket de l'application (`S3_BUCKET`). Chacune valide son entrée
// (ValidationError) ; un refus ou une panne du stockage sont rendus en BadGateway (502) ou
// ServiceUnavailable (503), sans détail du SDK.
export type StorageServices = {
  // Écrit un fichier venu du serveur (une photo recadrée, un fichier généré) et rend de quoi remplir sa
  // ligne `medias`. Un fichier de plus de 25 Mo se fait envoyer par `presign`.
  put(dto: PutObjectDto): Promise<StoredObject>
  // Écrit plusieurs fichiers (un tableau d'objets comme ceux de `put`), résultat fichier par fichier : S3 n'a
  // pas d'écriture groupée, chaque fichier est une requête, `STORAGE_PUT_MANY_CONCURRENCY` (5) à la fois.
  // `success` rend les objets écrits (de quoi remplir les lignes `medias`), `fail` les fichiers refusés
  // avec leur raison (`id` = la clé), sans faire échouer les autres ; les deux gardent l'ordre de la
  // demande. Ne lève que pour une entrée invalide, **avant d'écrire quoi que ce soit** : aucun fichier,
  // un fichier invalide (clé, corps de plus de 25 Mo, type) ou deux fichiers de même clé (ValidationError).
  putMany(dtos: PutManyDto): Promise<PutManyResult>
  // Retire un fichier du bucket. **Idempotent** : S3 répond pareil pour une clé absente, retirer deux
  // fois n'est pas une erreur.
  remove(key: string): Promise<void>
  // Retire plusieurs fichiers du bucket, résultat fichier par fichier : un fichier que S3 refuse est en
  // `fail` avec sa raison, sans faire échouer les autres, et une demande de plus de 1000 clés part en lots
  // (une requête S3 par lot). Une clé absente compte comme retirée, comme pour `remove` (idempotent). Un
  // lot dont la requête échoue (refus de S3, stockage injoignable) met ses clés en `fail` et les lots
  // suivants partent quand même. Ne lève que pour une entrée invalide : aucune clé, ou une clé refusée
  // (ValidationError, rien n'est supprimé) ; les clés répétées ne comptent qu'une fois.
  removeMany(keys: RemoveManyKeysDto): Promise<RemoveManyResult>
  // L'objet existe-t-il dans le bucket ? Une requête `HeadObject`, le fichier n'est pas lu. Lève
  // BadGateway / ServiceUnavailable si le stockage ne peut pas répondre : on ne sait pas, ce n'est pas `false`.
  exists(key: string): Promise<boolean>
  // Même question pour plusieurs clés, `STORAGE_EXISTS_MANY_CONCURRENCY` (5) requêtes à la fois : `found` les
  // clés dont l'objet existe, `missing` les autres, dans l'ordre de la demande. Les clés répétées ne comptent
  // qu'une fois. Lève pour une entrée invalide (aucune clé, ou une clé refusée : ValidationError) et, comme
  // `exists`, si une clé n'a pas pu être vérifiée.
  existsMany(keys: ExistsManyKeysDto): Promise<ExistsManyResult>
  // Lit un objet, **en flux** : tout le fichier, ou la plage d'octets `range` (« bytes=0-1023 ») quand le client lit
  // par morceaux (une vidéo qu'on avance, qu'on reprend). Le contenu n'est jamais chargé en mémoire. `signal`
  // coupe la lecture quand le client se déconnecte. Lève NotFound (clé absente), RangeNotSatisfiable (416 :
  // plage hors du fichier), ValidationError (clé ou plage invalide), BadGateway / ServiceUnavailable. Comme les
  // autres méthodes, ne vérifie aucun droit : la feature appelante contrôle l'accès.
  read(dto: ReadObjectDto, signal?: AbortSignal): Promise<StoredFile>
  // L'adresse signée d'un objet : `upload` (PUT, le navigateur l'envoie sans passer par le serveur) ou
  // `download` (GET, lecture sans bucket public).
  presign(dto: PresignDto): Promise<PresignedUrl>
  // Vide le bucket : supprime tous ses objets, par lots de 1000, et rend leur nombre. Destructif et sans
  // retour : à réserver à un script d'administration ou à des tests, **pas à une action de l'interface**.
  // Il faut nommer le bucket, et ce ne peut être que celui de l'application (BadRequest sinon). Les
  // versions d'un bucket versionné ne sont pas supprimées.
  clear(dto: ClearBucketDto): Promise<ClearBucketResult>
  // Supprime le bucket lui-même, qui doit être vide (Conflict sinon : `clear` d'abord) ; NotFound s'il
  // n'existe pas. Aussi destructif que `clear`, même garde : il faut le nommer, et ce ne peut être que
  // celui de l'application. Aucune méthode ne le recrée : le bucket doit exister pour le prochain `put`.
  delete(dto: DeleteBucketDto): Promise<void>
}
