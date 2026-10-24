import { z } from "zod"

import {
  DEFAULT_ORDER_BY,
  paginatedSchema,
  paginationSchema,
} from "@/core/params"

export const TAX_NAME_MAX_LENGTH = 60
export const TAX_DESCRIPTION_MAX_LENGTH = 255
// Le taux d'une taxe : un entier de 0 à 100 (7 pour 7 %).
export const TAX_VALUE_MAX = 100
export const TAX_SEARCH_MAX_LENGTH = 100
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_TAXES_MAX = 100

// Colonnes sur lesquelles la liste se trie.
export const TAX_SORT_FIELDS = [
  "name",
  "value",
  "createdAt",
  "updatedAt",
] as const

// Taxe telle qu'elle circule dans l'app. Les dates arrivent en texte ISO quand le front lit
// l'API : `coerce` les relit en `Date`.
export const TaxSchema = z.object({
  id: z.string(),
  name: z.string(),
  value: z.number().int(),
  description: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Tax = z.infer<typeof TaxSchema>

// Réponse de `GET /taxes` que le front valide.
export const TaxCollectionSchema = paginatedSchema(TaxSchema)

// Résultat de la suppression de plusieurs taxes, taxe par taxe : les ids traités, et pour chaque
// échec son id et sa raison (un message écrit pour l'utilisateur).
export const DeleteManyTaxesResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type DeleteManyTaxesResult = z.infer<typeof DeleteManyTaxesResultSchema>

export const taxIdSchema = z.string().trim().min(1, "Taxe introuvable.")

// Sans valeurs par défaut : `updateTaxSchema` en dérive, et un défaut y écraserait en base un
// champ que l'appelant n'a pas envoyé.
const taxFields = {
  name: z
    .string()
    .trim()
    .min(1, "Saisissez le nom de la taxe.")
    .max(
      TAX_NAME_MAX_LENGTH,
      `Trop long (${TAX_NAME_MAX_LENGTH} caractères au plus).`
    ),
  // Un taux entier, de 0 à 100 (7 pour 7 %). Zod refuse déjà NaN, l'infini et le texte.
  value: z
    .number("Saisissez un taux.")
    .int("Saisissez un taux entier (7 pour 7 %).")
    .min(0, "Le taux ne peut pas être négatif.")
    .max(TAX_VALUE_MAX, `Le taux ne dépasse pas ${TAX_VALUE_MAX}.`),
  // Facultative. `null` (ou un texte vide, que le service range en `null`) efface la description
  // d'une taxe ; l'omettre la laisse telle quelle.
  description: z
    .string()
    .trim()
    .max(
      TAX_DESCRIPTION_MAX_LENGTH,
      `Trop long (${TAX_DESCRIPTION_MAX_LENGTH} caractères au plus).`
    )
    .nullable()
    .optional(),
}

// Le formulaire de création reprend ce schéma. Le taux est obligatoire : il ne se devine pas.
export const createTaxSchema = z.object(taxFields)

export type CreateTaxDto = z.input<typeof createTaxSchema>

// Modification partielle : seuls les champs envoyés changent. Au moins un est exigé.
export const updateTaxSchema = z
  .object(taxFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdateTaxDto = z.infer<typeof updateTaxSchema>

// Recherche : chaque mot doit se retrouver dans le nom ou dans la description.
export const listTaxesSchema = paginationSchema.extend({
  search: z.string().trim().max(TAX_SEARCH_MAX_LENGTH).default(""),
  orderBy: z.enum(TAX_SORT_FIELDS).default(DEFAULT_ORDER_BY),
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListTaxesQuery` est la valeur validée,
// défauts appliqués, que les repositories reçoivent.
export type ListTaxesDto = z.input<typeof listTaxesSchema>
export type ListTaxesQuery = z.infer<typeof listTaxesSchema>

// La sélection d'une action multiple : 1 à `DELETE_MANY_TAXES_MAX` identifiants.
export const deleteManyTaxesSchema = z.object({
  ids: z
    .array(taxIdSchema)
    .min(1, "Sélectionnez au moins une taxe.")
    .max(
      DELETE_MANY_TAXES_MAX,
      `Pas plus de ${DELETE_MANY_TAXES_MAX} taxes à la fois.`
    )
    // Un identifiant coché deux fois ne compte qu'une fois.
    .transform((ids) => [...new Set(ids)]),
})

export type DeleteManyTaxesDto = z.input<typeof deleteManyTaxesSchema>
