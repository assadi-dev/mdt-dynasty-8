import { z } from "zod"

import {
  storageKeySchema,
  type StoredFile,
} from "@/features/storage/dto/schema"

export const MEDIA_NAME_MAX_LENGTH = 255
export const MEDIA_EXTENSION_MAX_LENGTH = 10
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_MEDIAS_MAX = 100

// Média tel qu'il circule dans l'app : les métadonnées d'un fichier du stockage S3, jamais son adresse
// (elle se signe ou se publie à la lecture, selon l'entité qui l'affiche). Les dates arrivent en texte ISO
// quand le front lit l'API : `coerce` les relit en `Date`.
export const MediaSchema = z.object({
  id: z.string(),
  originalName: z.string(),
  // En octets.
  size: z.number().int().nonnegative(),
  mimetype: z.string(),
  extension: z.string(),
  key: z.string(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Media = z.infer<typeof MediaSchema>

export const mediaIdSchema = z.string().trim().min(1, "Fichier introuvable.")

// La clé d'un média est la clé de son objet dans le stockage : même règle, une seule définition.
export const mediaKeySchema = storageKeySchema

// « image/jpeg » : le type et le sous-type, sans paramètre (« ; charset=… ») ni majuscule.
const MIMETYPE_PATTERN = /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/

// Ce qu'il faut pour enregistrer un fichier déjà écrit dans le stockage : `key` est celle de l'objet,
// les autres champs décrivent le fichier reçu (ils ne se devinent pas depuis la clé).
export const createMediaSchema = z.object({
  originalName: z
    .string()
    .trim()
    .min(1, "Le nom du fichier est obligatoire.")
    .max(
      MEDIA_NAME_MAX_LENGTH,
      `Le nom du fichier tient en ${MEDIA_NAME_MAX_LENGTH} caractères au plus.`
    ),
  size: z
    .number("La taille du fichier est invalide.")
    .int("La taille du fichier est invalide.")
    .positive("Le fichier est vide."),
  mimetype: z
    .string()
    .trim()
    .toLowerCase()
    .regex(MIMETYPE_PATTERN, "Type de fichier invalide."),
  // Sans point, en minuscules (« jpg »).
  extension: z
    .string()
    .trim()
    .toLowerCase()
    .max(
      MEDIA_EXTENSION_MAX_LENGTH,
      `L'extension tient en ${MEDIA_EXTENSION_MAX_LENGTH} caractères au plus.`
    )
    .regex(/^[a-z0-9]+$/, "Extension invalide (sans point)."),
  key: mediaKeySchema,
})

export type CreateMediaDto = z.input<typeof createMediaSchema>

// La sélection d'une action multiple : 1 à `DELETE_MANY_MEDIAS_MAX` éléments (ids ou clés).
function selectionSchema<TItem extends z.ZodType<string>>(item: TItem) {
  return (
    z
      .array(item)
      .min(1, "Sélectionnez au moins un fichier.")
      .max(
        DELETE_MANY_MEDIAS_MAX,
        `Pas plus de ${DELETE_MANY_MEDIAS_MAX} fichiers à la fois.`
      )
      // Un élément coché deux fois ne compte qu'une fois.
      .transform((items) => [...new Set(items)])
  )
}

export const deleteManyMediasSchema = z.object({
  ids: selectionSchema(mediaIdSchema),
})

export type DeleteManyMediasDto = z.input<typeof deleteManyMediasSchema>

// La même suppression, par les clés des fichiers.
export const deleteManyMediasByKeysSchema = z.object({
  keys: selectionSchema(mediaKeySchema),
})

export type DeleteManyMediasByKeysDto = z.input<
  typeof deleteManyMediasByKeysSchema
>

// Le résultat de la suppression multiple, fichier par fichier : les éléments supprimés, et pour chaque
// échec son élément et sa raison (un message écrit pour l'utilisateur). « Élément » : l'id du média pour
// `deleteMany`, sa clé pour `deleteManyByKeys` (c'est ce que l'appelant a donné).
export const DeleteManyMediasResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type DeleteManyMediasResult = z.infer<
  typeof DeleteManyMediasResultSchema
>
export type DeleteManyMediasByKeysResult = DeleteManyMediasResult

// Un fichier lu : ses métadonnées (le type à annoncer, le nom) et son contenu en flux (`StoredFile`, entier ou
// par morceaux).
export type MediaFile = { media: Media; file: StoredFile }
