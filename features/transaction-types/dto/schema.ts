import { z } from "zod"

import {
  DEFAULT_ORDER_BY,
  listParam,
  paginatedSchema,
  paginationSchema,
} from "@/core/params"

export const TRANSACTION_TYPE_NAME_MAX_LENGTH = 60
// Le pourcentage d'un type : un entier de 0 à 100.
export const TRANSACTION_TYPE_VALUE_MAX = 100
// Augmentation ou réduction : le sens dans lequel le pourcentage s'applique au prix. Formule retenue :
// `base + sign * ((base * value) / 100)`, `sign` valant 1 pour `increase` et -1 pour `decrease`.
export const TRANSACTION_OPERATORS = ["increase", "decrease"] as const
export type TransactionOperator = (typeof TRANSACTION_OPERATORS)[number]
// Location ou vente : ce que le type commercialise, donc le prix du bien qui sert de base (le loyer ou le
// prix de vente). Mêmes valeurs que `PROPERTY_COMMERCIAL_MODES`, sans `both`.
export const TRANSACTION_COMMERCIAL_MODES = ["rental", "sale"] as const
export type TransactionCommercialMode =
  (typeof TRANSACTION_COMMERCIAL_MODES)[number]
export const TRANSACTION_TYPE_SEARCH_MAX_LENGTH = 100
// Une valeur du filtre `zoneIds` de la liste qui garde les marges **sans secteur** (un identifiant de zone est un
// UUID : aucune collision).
export const TRANSACTION_TYPE_NO_ZONE = "none"
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_TRANSACTION_TYPES_MAX = 100

// Colonnes sur lesquelles la liste se trie.
export const TRANSACTION_TYPE_SORT_FIELDS = [
  "name",
  "value",
  "createdAt",
  "updatedAt",
] as const

// Le secteur d'une marge, tel que la liste le rend : son identifiant et son nom (le nom évite au front une
// seconde requête, et ne demande pas `zone:read` pour s'afficher).
export const TransactionTypeZoneSchema = z.object({
  id: z.string(),
  name: z.string(),
})

export type TransactionTypeZone = z.infer<typeof TransactionTypeZoneSchema>

// Type de transaction tel qu'il circule dans l'app. Les dates arrivent en texte ISO quand le
// front lit l'API : `coerce` les relit en `Date`. `zone` : le secteur de la marge, `null` sans secteur.
export const TransactionTypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  value: z.number().int(),
  operator: z.enum(TRANSACTION_OPERATORS),
  commercialMode: z.enum(TRANSACTION_COMMERCIAL_MODES),
  zone: TransactionTypeZoneSchema.nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type TransactionType = z.infer<typeof TransactionTypeSchema>

// Réponse de `GET /transaction-types` que le front valide.
export const TransactionTypeCollectionSchema = paginatedSchema(
  TransactionTypeSchema
)

// Résultat d'une action sur plusieurs types (suppression, affectation à un secteur), type par type : les
// ids traités, et pour chaque échec son id et sa raison (un message écrit pour l'utilisateur).
export const ManyTransactionTypesResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type ManyTransactionTypesResult = z.infer<
  typeof ManyTransactionTypesResultSchema
>

// La suppression de plusieurs types rend ce même résultat.
export const DeleteManyTransactionTypesResultSchema =
  ManyTransactionTypesResultSchema

export type DeleteManyTransactionTypesResult = ManyTransactionTypesResult

export const transactionTypeIdSchema = z
  .string()
  .trim()
  .min(1, "Type de transaction introuvable.")

// Sans valeurs par défaut : `updateTransactionTypeSchema` en dérive, et un défaut y écraserait
// en base un champ que l'appelant n'a pas envoyé.
const transactionTypeFields = {
  name: z
    .string()
    .trim()
    .min(1, "Saisissez le nom du type.")
    .max(
      TRANSACTION_TYPE_NAME_MAX_LENGTH,
      `Trop long (${TRANSACTION_TYPE_NAME_MAX_LENGTH} caractères au plus).`
    ),
  // Un pourcentage entier, de 0 à 100 (20 pour 20 %). Zod refuse déjà NaN, l'infini et le texte.
  value: z
    .number("Saisissez un pourcentage.")
    .int("Saisissez un pourcentage entier (20 pour 20 %).")
    .min(0, "Le pourcentage ne peut pas être négatif.")
    .max(
      TRANSACTION_TYPE_VALUE_MAX,
      `Le pourcentage ne dépasse pas ${TRANSACTION_TYPE_VALUE_MAX}.`
    ),
  operator: z.enum(
    TRANSACTION_OPERATORS,
    "Choisissez augmentation ou réduction."
  ),
  commercialMode: z.enum(
    TRANSACTION_COMMERCIAL_MODES,
    "Choisissez location ou vente."
  ),
  // Facultatif : le secteur (une zone) pour lequel la marge est définie. `null` (ou un texte vide, que le
  // service range en `null`) détache la marge de son secteur ; l'omettre la laisse telle quelle. Le service
  // vérifie que la zone existe.
  zoneId: z.string().trim().nullable().optional(),
}

// Le formulaire de création reprend ce schéma. La valeur, l'opérateur et le mode de commercialisation
// sont obligatoires : ils ne se devinent pas. Le secteur est facultatif.
export const createTransactionTypeSchema = z.object(transactionTypeFields)

export type CreateTransactionTypeDto = z.input<
  typeof createTransactionTypeSchema
>

// Modification partielle : seuls les champs envoyés changent. Au moins un est exigé.
export const updateTransactionTypeSchema = z
  .object(transactionTypeFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdateTransactionTypeDto = z.infer<
  typeof updateTransactionTypeSchema
>

// Recherche : chaque mot doit se retrouver dans le nom. Filtre `operator` : les augmentations ou les
// réductions seulement ; filtre `commercialMode` : les locations ou les ventes seulement (le formulaire
// d'une location / vente ne propose que les types du prix choisi) ; filtre `zoneIds` : les marges d'un ou de plusieurs
// secteurs (`zoneIds=a,b` : l'un ou l'autre ; `TRANSACTION_TYPE_NO_ZONE` parmi eux : celles sans secteur aussi) ;
// absents, tous les types.
export const listTransactionTypesSchema = paginationSchema.extend({
  search: z.string().trim().max(TRANSACTION_TYPE_SEARCH_MAX_LENGTH).default(""),
  operator: z.enum(TRANSACTION_OPERATORS).optional(),
  commercialMode: z.enum(TRANSACTION_COMMERCIAL_MODES).optional(),
  zoneIds: listParam("Secteur invalide.").optional(),
  orderBy: z.enum(TRANSACTION_TYPE_SORT_FIELDS).default(DEFAULT_ORDER_BY),
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListTransactionTypesQuery` est la valeur
// validée, défauts appliqués, que les repositories reçoivent.
export type ListTransactionTypesDto = z.input<typeof listTransactionTypesSchema>
export type ListTransactionTypesQuery = z.infer<
  typeof listTransactionTypesSchema
>

// La sélection d'une action multiple : 1 à `DELETE_MANY_TRANSACTION_TYPES_MAX` identifiants.
export const deleteManyTransactionTypesSchema = z.object({
  ids: z
    .array(transactionTypeIdSchema)
    .min(1, "Sélectionnez au moins un type de transaction.")
    .max(
      DELETE_MANY_TRANSACTION_TYPES_MAX,
      `Pas plus de ${DELETE_MANY_TRANSACTION_TYPES_MAX} types de transaction à la fois.`
    )
    // Un identifiant coché deux fois ne compte qu'une fois.
    .transform((ids) => [...new Set(ids)]),
})

export type DeleteManyTransactionTypesDto = z.input<
  typeof deleteManyTransactionTypesSchema
>

// Affecter plusieurs types au même secteur (`zoneId`), ou les en détacher (`null`, ou un texte vide que le service
// range en `null`). Le secteur est obligatoire dans la demande, même `null` : ne rien envoyer n'est pas
// « détacher ». Le service vérifie que la zone existe.
export const setZoneManyTransactionTypesSchema = z.object({
  ids: deleteManyTransactionTypesSchema.shape.ids,
  zoneId: z.string("Choisissez un secteur.").trim().nullable(),
})

export type SetZoneManyTransactionTypesDto = z.input<
  typeof setZoneManyTransactionTypesSchema
>
