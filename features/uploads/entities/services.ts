import type { ReceiveUploadDto, UploadedFile } from "../dto/schema"

// La réception des fichiers envoyés par le navigateur (Uppy). Première étape : le fichier est posé sur le
// disque du serveur, dans le dossier d'attente (`UPLOAD_CHUNK_DIR`, `chunk/` par défaut). Rien ne part
// encore sur S3 ni dans la table `medias` : la suite enverra le fichier par `StorageServices.put`, sous la
// clé rendue (`photos/1760875200000.jpg`), puis le retirera du disque.
export type UploadsServices = {
  // Reçoit un fichier (le champ `file` d'un formulaire `multipart/form-data`) et le pose sur le disque à
  // `{timestamp}/{timestamp}.{extension}`. `prefix` est son dossier dans le stockage, une valeur de
  // `S3_STORAGE_PREFIXES` : la clé rendue est `{prefix}/{timestamp}.{extension}`, celle qu'il aura sur S3.
  // Il faut un utilisateur connecté (401), pas de permission précise : le droit de rattacher le fichier à
  // un bien ou à un employé se vérifie quand on l'y rattache.
  // Valide le fichier et le dossier (ValidationError : absent, vide, trop gros, format refusé, dossier
  // manquant ou inconnu) ; une panne du disque remonte en erreur 500, sans le chemin.
  receive(dto: ReceiveUploadDto): Promise<UploadedFile>
}
