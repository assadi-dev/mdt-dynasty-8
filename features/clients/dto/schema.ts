import { z } from "zod"

import {
  booleanParam,
  DEFAULT_ORDER_BY,
  paginatedSchema,
  paginationSchema,
} from "@/core/params"
import { createdAtSchema } from "@/core/dates"
import { PHONE_MAX_LENGTH, PHONE_PATTERN } from "@/lib/phone"

export const CLIENT_GENDERS = ["male", "female"] as const

export const CLIENT_NAME_MAX_LENGTH = 60
export const CLIENT_SEARCH_MAX_LENGTH = 100
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_CLIENTS_MAX = 100

// Colonnes sur lesquelles la liste se trie.
export const CLIENT_SORT_FIELDS = [
  "lastName",
  "firstName",
  "createdAt",
  "updatedAt",
] as const

// Client tel qu'il circule dans l'app. Le téléphone absent en base revient vide (`""`) :
// l'UI n'a pas de `null` à gérer. Les dates arrivent en texte ISO quand le front lit l'API :
// `coerce` les relit en `Date`.
export const ClientSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  phone: z.string(),
  gender: z.enum(CLIENT_GENDERS),
  isDead: z.boolean(),
  // Nombre de contrats (ventes et locations) du client, affiché sur sa carte. Facultatif : il
  // viendra de la feature `transactions`, qui n'existe pas encore ; absent, la carte n'en parle pas.
  // En attendant, le service le renvoie à 0 (`clientFactory`, provisoire).
  contractCount: z.number().int().nonnegative().optional(),
  // Nombre de documents du client, affiché sur sa carte. Facultatif comme `contractCount` : il
  // viendra de la feature `storage/`, qui n'a pas encore de lien avec les clients ; absent, la
  // carte n'en parle pas. Le service le renvoie à 0 en attendant (`clientFactory`, provisoire).
  documentCount: z.number().int().nonnegative().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Client = z.infer<typeof ClientSchema>

// Réponses de l'API que le front valide : la page de clients de `GET /clients` et le résultat
// d'une action sur plusieurs clients.
export const ClientCollectionSchema = paginatedSchema(ClientSchema)

// Action sur plusieurs clients (suppression, déclaration de décès), client par client : les ids
// traités, et pour chaque échec son id et sa raison (un message écrit pour l'utilisateur).
export const ManyClientsResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type ManyClientsResult = z.infer<typeof ManyClientsResultSchema>

// Le résultat de la suppression multiple.
export const DeleteManyClientsResultSchema = ManyClientsResultSchema
export type DeleteManyClientsResult = ManyClientsResult

export const clientIdSchema = z.string().trim().min(1, "Client introuvable.")

function nameField(missing: string) {
  return z
    .string()
    .trim()
    .min(1, missing)
    .max(
      CLIENT_NAME_MAX_LENGTH,
      `Trop long (${CLIENT_NAME_MAX_LENGTH} caractères au plus).`
    )
}

// Facultatif : vide = pas de numéro.
const phoneField = z
  .string()
  .trim()
  .max(PHONE_MAX_LENGTH, "Numéro de téléphone trop long.")
  .refine(
    (value) => value === "" || PHONE_PATTERN.test(value),
    "Numéro de téléphone invalide."
  )

// Sans valeurs par défaut : `updateClientSchema` en dérive, et un défaut y écraserait en
// base un champ que l'appelant n'a pas envoyé.
const clientFields = {
  firstName: nameField("Saisissez le prénom."),
  lastName: nameField("Saisissez le nom."),
  phone: phoneField,
  // Obligatoire, comme pour un employé : le genre ne se devine jamais.
  gender: z.enum(CLIENT_GENDERS, "Choisissez un genre."),
  isDead: z.boolean(),
}

// Le formulaire de création reprend ce schéma. Le téléphone et `isDead` peuvent manquer ;
// `CreateClientDto` est ce que l'appelant fournit, la valeur validée a toujours les deux.
export const createClientSchema = z.object({
  ...clientFields,
  phone: phoneField.default(""),
  isDead: z.boolean().default(false),
  // La date de création d'un client repris d'une autre source (l'outil d'import de la V1) ; absente, c'est maintenant.
  createdAt: createdAtSchema.optional(),
})

export type CreateClientDto = z.input<typeof createClientSchema>
// La valeur validée : téléphone et `isDead` toujours présents.
export type CreateClient = z.infer<typeof createClientSchema>

// Modification partielle : seuls les champs envoyés changent (basculer `isDead` ne demande
// pas de renvoyer toute la fiche). Au moins un champ est exigé.
export const updateClientSchema = z
  .object(clientFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdateClientDto = z.infer<typeof updateClientSchema>

// Recherche : chaque mot doit se retrouver dans le prénom, le nom ou le téléphone.
export const listClientsSchema = paginationSchema.extend({
  search: z.string().trim().max(CLIENT_SEARCH_MAX_LENGTH).default(""),
  gender: z.enum(CLIENT_GENDERS).optional(),
  isDead: booleanParam("Filtre « décédé » invalide.").optional(),
  orderBy: z.enum(CLIENT_SORT_FIELDS).default(DEFAULT_ORDER_BY),
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListClientsQuery` est la valeur validée,
// défauts appliqués, que les repositories reçoivent.
export type ListClientsDto = z.input<typeof listClientsSchema>
export type ListClientsQuery = z.infer<typeof listClientsSchema>

// La sélection d'une action multiple : 1 à `DELETE_MANY_CLIENTS_MAX` identifiants.
const clientIdsSchema = z
  .array(clientIdSchema)
  .min(1, "Sélectionnez au moins un client.")
  .max(
    DELETE_MANY_CLIENTS_MAX,
    `Pas plus de ${DELETE_MANY_CLIENTS_MAX} clients à la fois.`
  )
  // Un identifiant coché deux fois ne compte qu'une fois.
  .transform((ids) => [...new Set(ids)])

export const deleteManyClientsSchema = z.object({ ids: clientIdsSchema })

export type DeleteManyClientsDto = z.input<typeof deleteManyClientsSchema>

// Déclaration de décès : `isDead` à `true` déclare le décès, à `false` le retire. Même sélection
// que la suppression multiple ; l'état demandé est obligatoire (il ne se devine pas).
export const declareDeathManyClientsSchema = z.object({
  ids: clientIdsSchema,
  isDead: z.boolean("Indiquez l'état du décès."),
})

export type DeclareDeathManyClientsDto = z.input<
  typeof declareDeathManyClientsSchema
>
