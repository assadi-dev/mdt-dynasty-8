import { z } from "zod"

import {
  DEFAULT_ORDER_BY,
  paginatedSchema,
  paginationSchema,
} from "@/core/params"

// Les fichiers qu'un document de client accepte, et l'extension que le serveur leur donne. Elle vient du type
// MIME, jamais du nom envoyé par le navigateur (« mandat.php » envoyé en `application/pdf` s'écrit en `.pdf`).
// Pas de recadrage : le fichier est gardé tel qu'il a été envoyé.
export const CLIENT_DOCUMENT_MIME_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "application/pdf": "pdf",
} as const

export type ClientDocumentMimeType = keyof typeof CLIENT_DOCUMENT_MIME_TYPES

export function isClientDocumentMimeType(
  type: string
): type is ClientDocumentMimeType {
  return Object.hasOwn(CLIENT_DOCUMENT_MIME_TYPES, type)
}

// 5 Mo au plus par fichier, et 10 fichiers au plus par ajout (la fenêtre d'ajout est multiple).
export const CLIENT_DOCUMENT_MAX_SIZE = 5 * 1024 * 1024
export const CLIENT_DOCUMENT_MAX_FILES = 10
export const CLIENT_DOCUMENT_TITLE_MAX_LENGTH = 120
export const CLIENT_DOCUMENT_DESCRIPTION_MAX_LENGTH = 500
export const CLIENT_DOCUMENT_SEARCH_MAX_LENGTH = 100
export const CLIENT_DOCUMENT_NAME_MAX_LENGTH = 255

// Colonnes sur lesquelles la liste se trie : la date d'ajout (récents d'abord par défaut) ou le titre.
export const CLIENT_DOCUMENT_SORT_FIELDS = ["createdAt", "title"] as const

// Un document de client tel qu'il circule dans l'app : son titre et sa description (null = aucune) avec ce qui
// décrit le fichier (nom d'origine, type, taille en octets) et sa clé de stockage, avec laquelle on ouvre le
// fichier (`GET /api/v1/media?key=`). Les dates arrivent en texte ISO quand le front lit l'API : `coerce` les
// relit en `Date`.
export const ClientDocumentSchema = z.object({
  id: z.string(),
  clientId: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  originalName: z.string(),
  mimetype: z.string(),
  extension: z.string(),
  size: z.number().int().nonnegative(),
  key: z.string(),
  createdAt: z.coerce.date(),
})

export type ClientDocument = z.infer<typeof ClientDocumentSchema>

export const ClientDocumentCollectionSchema =
  paginatedSchema(ClientDocumentSchema)

export const clientDocumentIdSchema = z
  .string()
  .trim()
  .min(1, "Document introuvable.")

const MAX_SIZE_LABEL = `${CLIENT_DOCUMENT_MAX_SIZE / (1024 * 1024)} Mo`

// Le fichier envoyé. Chaque contrôle arrête les suivants (`abort`) : le message dit la première raison du
// refus. Le même schéma sert au formulaire (React Hook Form) et à l'API.
const clientDocumentFileSchema = z
  .instanceof(File, { error: "Choisissez un fichier." })
  .refine((file) => file.size > 0, {
    error: "Le fichier est vide.",
    abort: true,
  })
  .refine((file) => file.size <= CLIENT_DOCUMENT_MAX_SIZE, {
    error: `Le fichier dépasse ${MAX_SIZE_LABEL}.`,
    abort: true,
  })
  .refine((file) => isClientDocumentMimeType(file.type), {
    error: "Format non accepté : PNG, JPG, WebP, AVIF ou PDF.",
    abort: true,
  })

// Ce qu'il faut pour ajouter un document : le fichier, un titre et une description facultatifs. Un titre vide
// prend le nom du fichier sans son extension ; une description vide n'est pas gardée (null en base).
export const createClientDocumentSchema = z.object({
  file: clientDocumentFileSchema,
  title: z
    .string()
    .trim()
    .max(
      CLIENT_DOCUMENT_TITLE_MAX_LENGTH,
      `Trop long (${CLIENT_DOCUMENT_TITLE_MAX_LENGTH} caractères au plus).`
    )
    .default(""),
  description: z
    .string()
    .trim()
    .max(
      CLIENT_DOCUMENT_DESCRIPTION_MAX_LENGTH,
      `Trop long (${CLIENT_DOCUMENT_DESCRIPTION_MAX_LENGTH} caractères au plus).`
    )
    .default(""),
})

// Ce que l'appelant fournit (titre et description peuvent manquer) ; la valeur validée a toujours les deux.
export type CreateClientDocumentDto = z.input<typeof createClientDocumentSchema>
export type CreateClientDocument = z.infer<typeof createClientDocumentSchema>

// La fenêtre d'ajout est multiple : 1 à `CLIENT_DOCUMENT_MAX_FILES` fichiers, chacun avec son titre et sa description.
// Chaque fichier devient un document, **envoyé seul** (`POST /api/v1/client/[id]/document`, une requête par
// fichier : un échec ne perd pas les autres, et chaque requête reste sous 5 Mo). Ce schéma est celui du
// formulaire ; l'API, elle, ne reçoit qu'un fichier à la fois.
export const createClientDocumentsSchema = z.object({
  documents: z
    .array(createClientDocumentSchema)
    .min(1, "Choisissez au moins un fichier.")
    .max(
      CLIENT_DOCUMENT_MAX_FILES,
      `${CLIENT_DOCUMENT_MAX_FILES} fichiers au plus.`
    ),
})

export type CreateClientDocumentsDto = z.input<
  typeof createClientDocumentsSchema
>
export type CreateClientDocuments = z.infer<typeof createClientDocumentsSchema>

// Recherche : chaque mot doit se retrouver dans le titre, la description ou le nom du fichier.
export const listClientDocumentsSchema = paginationSchema.extend({
  search: z.string().trim().max(CLIENT_DOCUMENT_SEARCH_MAX_LENGTH).default(""),
  orderBy: z.enum(CLIENT_DOCUMENT_SORT_FIELDS).default(DEFAULT_ORDER_BY),
})

export type ListClientDocumentsDto = z.input<typeof listClientDocumentsSchema>
export type ListClientDocumentsQuery = z.infer<typeof listClientDocumentsSchema>
