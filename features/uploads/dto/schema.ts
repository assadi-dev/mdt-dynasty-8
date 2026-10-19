import { z } from "zod"

// Les fichiers que la réception accepte, et l'extension que le serveur leur donne. L'extension vient du
// type MIME vérifié, jamais du nom envoyé par le navigateur : « photo.php » ou « ../x.png » ne décident
// de rien sur le disque. Pour accepter un autre format, on l'ajoute ici.
export const UPLOAD_MIME_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
} as const

export type UploadMimeType = keyof typeof UPLOAD_MIME_TYPES

// Plafond d'un fichier reçu (octets). Les écrans posent leur propre limite, plus basse (500 Ko pour une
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
    error: "Format non accepté : JPG ou PNG uniquement.",
    abort: true,
  })

// Ce que reçoit `receive` : le corps du formulaire. Les autres champs (Uppy ajoute `name`, `type`…) sont
// ignorés.
export const receiveUploadSchema = z.object(
  { file: uploadFileSchema },
  { error: "Aucun fichier reçu." }
)

export type ReceiveUploadDto = z.input<typeof receiveUploadSchema>

// Un fichier reçu et posé sur le disque. `key` est sa clé (`{timestamp}/{timestamp}.{extension}`, relative
// au dossier d'attente) : c'est elle que l'envoi sur S3, puis la ligne `medias`, reprendront. Les autres
// champs sont ceux de `medias`, que le disque ne garde pas (le nom d'origine surtout).
export const UploadedFileSchema = z.object({
  key: z.string(),
  originalName: z.string(),
  size: z.number().int().min(1),
  mimetype: z.string(),
  extension: z.string(),
  savedPath: z.string(),
})

export type UploadedFile = z.infer<typeof UploadedFileSchema>
