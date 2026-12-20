// Les dossiers du stockage où le navigateur peut envoyer un fichier (`POST /api/v1/upload/pictures?prefix=`) :
// une **liste fermée**, jamais un texte libre dans une clé. La clé d'un fichier est `{dossier}/{timestamp}.{ext}`.
export const S3_STORAGE_PREFIXES = {
  // Une photo sans propriétaire précis (« photos/1760875200000.jpg »).
  pictures: "photos",
  // Une photo de décorateur : « photos/decorators/1760875200000.jpg ».
  decoratorPictures: "photos/decorators",
  // Une réalisation d'un décorateur : « photos/decorators/works/1760875200000.jpg ».
  decoratorWorks: "photos/decorators/works",
  // Une photo de bien : « photos/properties/1760875200000.jpg ».
  propertyPictures: "photos/properties",
  // Une photo de profil d'employé : « photos/employees/1760875200000.jpg ».
  employeesPictures: "photos/employees",
  videos: "videos",
  documents: "documents",
} as const

export type S3StoragePrefix =
  (typeof S3_STORAGE_PREFIXES)[keyof typeof S3_STORAGE_PREFIXES]
