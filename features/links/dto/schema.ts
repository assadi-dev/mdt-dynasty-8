import { z } from "zod"

import { booleanParam, paginatedSchema } from "@/core/params"
import { createCollectionQuerySchema } from "@/features/paginations/dto/schema"

export const LINK_TITLE_MAX_LENGTH = 60
// La description tient sur une ligne de carte (maquette `Nw1WO`).
export const LINK_DESCRIPTION_MAX_LENGTH = 50
export const LINK_URL_MAX_LENGTH = 2048
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_LINKS_MAX = 100

// Colonnes sur lesquelles la liste se trie. Les liens publics passent toujours avant les liens
// personnels, quel que soit le tri (`findPage`).
export const LINK_SORT_FIELDS = ["title", "createdAt", "updatedAt"] as const

// Ce que dit la vérification d'un lien avant de l'afficher dans le navigateur intégré :
//  - `embeddable` : le site accepte d'être affiché dans une autre application ;
//  - `refused` : il le refuse (`X-Frame-Options`, `Content-Security-Policy: frame-ancestors`) ;
//  - `insecure` : l'adresse commence par `http://`, que le navigateur intégré n'ouvre pas ;
//  - `unreachable` : le serveur de l'app n'a pas pu joindre le site ; le navigateur essaie quand même ;
//  - `internal` : le lien est une page de l'application (`/properties`), qui ne s'ouvre pas dans le
//    navigateur intégré mais directement (il n'y a rien à vérifier).
export const LINK_FRAME_STATUSES = [
  "embeddable",
  "refused",
  "insecure",
  "unreachable",
  "internal",
] as const

// Noms d'hôte d'un réseau privé : un lien n'y mène jamais (le serveur de l'app les interroge pour
// vérifier l'affichage, cf. `findFramePolicy`). Les adresses IP et `localhost` sont déjà refusées
// par le format de domaine.
const PRIVATE_HOST_SUFFIXES = [".local", ".localhost", ".internal", ".lan"]

const URL_INVALID =
  "Adresse invalide : elle commence par https://, http:// ou / (page de l'application)."

// Une adresse web : `https://` ou `http://`, un nom de domaine (pas d'adresse IP), hors réseau privé.
const webUrlSchema = z
  .url({
    protocol: /^https?$/,
    hostname: z.regexes.domain,
    error: URL_INVALID,
  })
  // Zod passe ici même quand le format a échoué : une adresse illisible n'est pas relue.
  .refine((value) => {
    if (!URL.canParse(value)) return true
    const { hostname } = new URL(value)
    return !PRIVATE_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  }, URL_INVALID)

// Une adresse que le serveur de l'app peut interroger pour vérifier l'affichage (`findFramePolicy`) :
// `https://` ou `http://`, un nom de domaine (pas d'adresse IP), hors réseau privé. Une page de
// l'application n'en est pas une.
export function isPublicWebUrl(value: string) {
  return webUrlSchema.safeParse(value).success
}

// Un chemin de l'application (`/properties?category=Appartement#haut`), pour un lien qui mène à l'une de
// ses pages. **L'existence de la route n'est pas vérifiée** (une page peut naître après le lien) : Next
// répond 404 à qui suit un chemin inconnu. Ce qu'on refuse, c'est ce qui sortirait de l'application :
//  - `//hote` et `/\hote` : un chemin sans protocole que le navigateur lit comme un autre site ;
//  - les caractères de contrôle et l'antislash ;
//  - `/api` : les routes de l'API ne sont pas des pages.
const INTERNAL_PATH = /^\/(?![/\\])[^\\\u0000-\u001f\u007f]*$/
export function isInternalPath(value: string) {
  return INTERNAL_PATH.test(value) && !/^\/api(?:[/?#]|$)/i.test(value)
}

const linkUrlSchema = z
  .string()
  .trim()
  .min(1, "Saisissez l'adresse du lien.")
  .max(LINK_URL_MAX_LENGTH, "Adresse trop longue.")
  .refine(
    (value) => isInternalPath(value) || isPublicWebUrl(value),
    URL_INVALID
  )

// Un lien tel qu'il circule dans l'app. La description absente en base revient vide (`""`). Les
// dates arrivent en texte ISO quand le front lit l'API : `coerce` les relit en `Date`.
export const LinkSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  url: z.string(),
  isPublic: z.boolean(),
  // Le lien est de l'utilisateur connecté (sa fiche en est l'auteur). L'auteur lui-même n'est jamais exposé :
  // la liste dit seulement « à moi » ou non, ce qui suffit à décider de ce qu'on peut cocher.
  isMine: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Link = z.infer<typeof LinkSchema>

export const LinkCollectionSchema = paginatedSchema(LinkSchema)

export const LinkFrameSchema = z.object({
  status: z.enum(LINK_FRAME_STATUSES),
})

export type LinkFrame = z.infer<typeof LinkFrameSchema>
export type LinkFrameStatus = LinkFrame["status"]

export const linkIdSchema = z.string().trim().min(1, "Lien introuvable.")

// Sans valeurs par défaut : `updateLinkSchema` en dérive, et un défaut y écraserait en base un
// champ que l'appelant n'a pas envoyé.
const linkFields = {
  title: z
    .string()
    .trim()
    .min(1, "Saisissez le titre du lien.")
    .max(
      LINK_TITLE_MAX_LENGTH,
      `Trop long (${LINK_TITLE_MAX_LENGTH} caractères au plus).`
    ),
  // Facultative : vide = pas de description.
  description: z
    .string()
    .trim()
    .max(
      LINK_DESCRIPTION_MAX_LENGTH,
      `Trop longue (${LINK_DESCRIPTION_MAX_LENGTH} caractères au plus).`
    ),
  url: linkUrlSchema,
  isPublic: z.boolean(),
}

// Le formulaire d'ajout reprend ce schéma. La description et `isPublic` peuvent manquer ;
// `CreateLinkDto` est ce que l'appelant fournit, la valeur validée a toujours les deux.
export const createLinkSchema = z.object({
  ...linkFields,
  description: linkFields.description.default(""),
  isPublic: z.boolean().default(false),
})

export type CreateLinkDto = z.input<typeof createLinkSchema>
export type CreateLink = z.infer<typeof createLinkSchema>

// Modification partielle : seuls les champs envoyés changent. Au moins un champ est exigé.
export const updateLinkSchema = z
  .object(linkFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdateLinkDto = z.infer<typeof updateLinkSchema>

// Recherche : chaque mot dans le titre, la description ou l'adresse. Filtre `isPublic` : `true` les
// liens de l'agence, `false` les liens personnels, absent tous ceux que l'utilisateur voit.
export const listLinksSchema = createCollectionQuerySchema({
  sortFields: LINK_SORT_FIELDS,
  defaultOrderBy: "createdAt",
  filters: {
    isPublic: booleanParam("Filtre « public » invalide.").optional(),
  },
})

export type ListLinksDto = z.input<typeof listLinksSchema>
export type ListLinksQuery = z.infer<typeof listLinksSchema>

// Suppression de plusieurs liens, lien par lien : les ids supprimés, et pour chaque échec son id et
// sa raison (un message écrit pour l'utilisateur).
export const DeleteManyLinksResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type DeleteManyLinksResult = z.infer<typeof DeleteManyLinksResultSchema>

// La sélection d'une suppression multiple : 1 à `DELETE_MANY_LINKS_MAX` identifiants. Les liens de
// l'agence qui s'y glissent ne sont pas supprimés (ils sont rendus en `fail`).
export const deleteManyLinksSchema = z.object({
  ids: z
    .array(linkIdSchema)
    .min(1, "Sélectionnez au moins un lien.")
    .max(
      DELETE_MANY_LINKS_MAX,
      `Pas plus de ${DELETE_MANY_LINKS_MAX} liens à la fois.`
    )
    // Un identifiant coché deux fois ne compte qu'une fois.
    .transform((ids) => [...new Set(ids)]),
})

export type DeleteManyLinksDto = z.input<typeof deleteManyLinksSchema>
