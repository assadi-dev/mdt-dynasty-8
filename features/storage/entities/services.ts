import type {
  ClearBucketDto,
  ClearBucketResult,
  DeleteBucketDto,
  PresignDto,
  PresignedUrl,
  PutObjectDto,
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
  // Retire un fichier du bucket. **Idempotent** : S3 répond pareil pour une clé absente, retirer deux
  // fois n'est pas une erreur.
  remove(key: string): Promise<void>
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
