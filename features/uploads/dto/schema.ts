import { z } from "zod"

import { S3_STORAGE_PREFIXES } from "@/core/storage"

// Les fichiers que la réception accepte, et l'extension que le serveur leur donne. L'extension vient du
// type MIME vérifié, jamais du nom envoyé par le navigateur : « photo.php » ou « ../x.png » ne décident
// de rien sur le disque. Pour accepter un autre format, on l'ajoute ici.
export const UPLOAD_MIME_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const

export type UploadMimeType = keyof typeof UPLOAD_MIME_TYPES

// Plafond d'un fichier reçu (octets). Les écrans posent leur propre limite, plus basse (800 Ko pour une
// photo de bien) : celui-ci borne seulement ce que le serveur lit en mémoire. À confirmer.
export const UPLOAD_MAX_SIZE = 5 * 1024 * 1024
// Longueur maximale du nom d'origine qu'on rend (la colonne `medias.originalName` à venir).
export const UPLOAD_NAME_MAX_LENGTH = 255

export function isUploadMimeType(type: string): type is UploadMimeType {
  return Object.hasOwn(UPLOAD_MIME_TYPES, type)
}

const MAX_SIZE_LABEL = `${UPLOAD_MAX_SIZE / (1024 * 1024)} Mo`

// Le fichier reçu : un champ `file` du formulaire. Chaque contrôle arrête les suivants (`abort`), pour
// que le message dise la première raison du refus.
const uploadFileSchema = z
  .instanceof(File, { error: "Aucun fichier reçu." })
  .refine((file) => file.size > 0, {
    error: "Le fichier est vide.",
    abort: true,
  })
  .refine((file) => file.size <= UPLOAD_MAX_SIZE, {
    error: `Le fichier dépasse ${MAX_SIZE_LABEL}.`,
    abort: true,
  })
  .refine((file) => isUploadMimeType(file.type), {
    error: "Format non accepté : JPG, PNG, WebP ou AVIF.",
    abort: true,
  })

// Le dossier de destination du fichier dans le stockage : l'une des valeurs de `S3_STORAGE_PREFIXES`
// (`core/storage.ts` : « photos », « photos/decorators », « photos/properties », « videos », « documents »). Le
// navigateur le donne en paramètre de l'adresse (`/api/v1/upload/pictures?prefix=photos/decorators`). Il est obligatoire et vient d'une liste fermée : jamais un
// texte libre, qui finirait dans une clé de stockage.
const uploadPrefixSchema = z.enum(Object.values(S3_STORAGE_PREFIXES), {
  error: (issue) =>
    issue.input === undefined
      ? "Dossier de stockage manquant."
      : "Dossier de stockage inconnu.",
})

// Ce que reçoit `receive` : le fichier (le champ `file` du formulaire) et son dossier de destination. Les
// autres champs du formulaire (Uppy ajoute `name`, `type`…) sont ignorés.
export const receiveUploadSchema = z.object(
  { file: uploadFileSchema, prefix: uploadPrefixSchema },
  { error: "Aucun fichier reçu." }
)

export type ReceiveUploadDto = z.input<typeof receiveUploadSchema>

// Un fichier reçu et posé sur le disque. `key` est sa clé dans le stockage, celle qu'il aura sur S3 :
// `{prefix}/{timestamp}.{extension}` (« photos/1760875200000.jpg »). `savedPath` est son chemin sur le
// disque, relatif au dossier d'attente (`{timestamp}/{timestamp}.{extension}`) : le serveur le garde pour
// lui, la route ne le rend pas. Le timestamp de la clé est celui du chemin, qui permet de retrouver le
// fichier. Les autres champs sont ceux de `medias`, que le disque ne garde pas (le nom d'origine surtout).
export const UploadedFileSchema = z.object({
  key: z.string(),
  originalName: z.string(),
  size: z.number().int().min(1),
  mimetype: z.string(),
  extension: z.string(),
  savedPath: z.string(),
})

export type UploadedFile = z.infer<typeof UploadedFileSchema>

// Ce que la route d'envoi des photos (`POST /api/v1/upload/pictures`) rend au navigateur. Un fichier est en
// `success` quand le stockage l'a écrit **et** que sa ligne `medias` existe : `id` est l'id de ce média (celui
// que la création d'un bien attend pour une photo), `key` sa clé dans le stockage. Sans ligne, le fichier est
// retiré du stockage et rendu en `fail` : le navigateur n'a jamais une clé sans id. `fail.id` est la clé que
// le serveur avait donnée au fichier ; le navigateur le reconnaît par `originalName`.
export const UploadedPictureSchema = z.object({
  id: z.string(),
  key: z.string(),
  originalName: z.string(),
  size: z.number().int().min(0),
  contentType: z.string(),
  extension: z.string(),
})

export type UploadedPicture = z.infer<typeof UploadedPictureSchema>

export const UploadPicturesResultSchema = z.object({
  success: z.array(UploadedPictureSchema),
  fail: z.array(
    z.object({ id: z.string(), reason: z.string(), originalName: z.string() })
  ),
})

export type UploadPicturesResult = z.infer<typeof UploadPicturesResultSchema>
