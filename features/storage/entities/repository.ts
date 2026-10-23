// Les contrats d'accès au stockage S3 (le SDK `@aws-sdk/client-s3`, par `lib/s3-storage.ts`). Pas de type
// Drizzle ici : la source est externe. Chaque méthode reçoit le bucket : un repository ne connaît pas
// la configuration, le service la lui donne.

import type { StoredFile } from "../dto/schema"

export type PresignInput = {
  bucket: string
  key: string
  // Secondes.
  expiresIn: number
}

export type DeleteManyResult = {
  // Les clés que S3 a supprimées.
  deleted: string[]
  // Celles qu'il a refusées, chacune avec son motif.
  failed: { key: string; message: string }[]
}

export interface IStorageReadRepository {
  // L'objet existe-t-il ? Une requête `HeadObject`, sans lire le fichier. S3 répond « introuvable » pour une
  // clé absente (`false`) ; toute autre erreur (droits, réseau) est relancée : on ne sait pas, ce n'est pas
  // « absent ». Un bucket absent répond aussi « introuvable » à un HEAD (pas de corps pour le distinguer).
  exists(input: { bucket: string; key: string }): Promise<boolean>
  // Lit l'objet (`GetObject`), tout le fichier ou la plage `range` (« bytes=0-1023 », déjà validée), en flux : le
  // contenu n'est pas chargé en mémoire. `null` si la clé n'existe pas. `signal` coupe la lecture quand le client
  // s'en va. Un refus de S3, dont `InvalidRange` (plage hors du fichier), est relancé tel quel : c'est le service
  // qui le traduit.
  getObject(input: {
    bucket: string
    key: string
    range?: string
    signal?: AbortSignal
  }): Promise<StoredFile | null>
  // L'adresse signée pour lire un objet. Aucune requête réseau : l'URL se calcule avec la clé secrète.
  presignGet(input: PresignInput): Promise<string>
  // Au plus `limit` clés du bucket (la première page de la liste : après une suppression, la page
  // suivante est ce qui reste).
  listKeys(input: { bucket: string; limit: number }): Promise<string[]>
}

export interface IStorageWriteRepository {
  // Écrit (ou remplace) l'objet. Rend l'empreinte (`ETag`) sans ses guillemets.
  put(input: {
    bucket: string
    key: string
    body: string | Uint8Array
    contentType: string
  }): Promise<{ etag: string | null }>
  // Supprime l'objet. S3 répond de la même façon qu'il existe ou non : pas d'erreur sur une clé absente.
  delete(input: { bucket: string; key: string }): Promise<void>
  // Supprime jusqu'à 1000 objets en une requête, et dit ce qui a été supprimé ou refusé.
  deleteMany(input: {
    bucket: string
    keys: string[]
  }): Promise<DeleteManyResult>
  // Supprime le bucket lui-même, qui doit être vide (S3 refuse sinon : `BucketNotEmpty`).
  deleteBucket(input: { bucket: string }): Promise<void>
  // L'adresse signée pour envoyer un objet. Le `Content-Type` signé, s'il y en a un, est à renvoyer
  // par le client dans ses en-têtes.
  presignPut(
    input: PresignInput & { contentType?: string }
  ): Promise<{ url: string; headers: Record<string, string> }>
}
