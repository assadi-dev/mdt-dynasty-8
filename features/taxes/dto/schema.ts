import { z } from "zod"

import {
  DEFAULT_ORDER_BY,
  paginatedSchema,
  paginationSchema,
} from "@/core/params"

export const TAX_NAME_MAX_LENGTH = 60
export const TAX_DESCRIPTION_MAX_LENGTH = 255
// Ce que la valeur d'une taxe exprime : un montant en dollars ajouté tel quel au prix (`fixed`, fixe), ou un
// pourcentage entier du prix (`percent`, pourcentage).
export const TAX_TYPES = ["fixed", "percent"] as const

export type TaxType = (typeof TAX_TYPES)[number]

// Le taux d'une taxe en pourcentage : un entier de 0 à 100 (7 pour 7 %).
export const TAX_VALUE_MAX = 100
// Le montant d'une taxe fixe, en dollars : un entier de 0 à ce plafond (borne la colonne et les totaux).
export const TAX_FIXED_MAX = 1_000_000
export const TAX_SEARCH_MAX_LENGTH = 100
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_TAXES_MAX = 100

// Colonnes sur lesquelles la liste se trie.
export const TAX_SORT_FIELDS = [
  "name",
  "type",
  "value",
  "createdAt",
  "updatedAt",
] as const

// Taxe telle qu'elle circule dans l'app. Les dates arrivent en texte ISO quand le front lit
// l'API : `coerce` les relit en `Date`.
export const TaxSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(TAX_TYPES),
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

// Le message d'un pourcentage au-delà de `TAX_VALUE_MAX`.
export const TAX_PERCENT_TOO_HIGH = `Le taux ne dépasse pas ${TAX_VALUE_MAX}.`

// Une valeur tient-elle dans son type ? Un montant fixe, jusqu'à `TAX_FIXED_MAX` (déjà garanti par le champ) ;
// un pourcentage, jusqu'à `TAX_VALUE_MAX`. Partagée avec le service, qui contrôle le type et la valeur
// ensemble quand une modification n'en envoie qu'un des deux.
export function isTaxValueValid(type: TaxType, value: number) {
  return type !== "percent" || value <= TAX_VALUE_MAX
}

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
  // Fixe ou pourcentage : obligatoire, il ne se devine pas.
  type: z.enum(TAX_TYPES, "Choisissez le type de la taxe."),
  // Un entier, de 0 au plafond d'un montant fixe. Le plafond d'un pourcentage (100) dépend du type :
  // `checkTaxValue` le contrôle une fois le type connu. Zod refuse déjà NaN, l'infini et le texte.
  value: z
    .number("Saisissez une valeur.")
    .int("Saisissez un nombre entier.")
    .min(0, "La valeur ne peut pas être négative.")
    .max(TAX_FIXED_MAX, `La valeur ne dépasse pas ${TAX_FIXED_MAX}.`),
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

// Le formulaire de création reprend ce schéma. Le type et la valeur sont obligatoires : ils ne se devinent pas.
export const createTaxSchema = z.object(taxFields).superRefine((tax, ctx) => {
  if (!isTaxValueValid(tax.type, tax.value)) {
    ctx.addIssue({
      code: "custom",
      path: ["value"],
      message: TAX_PERCENT_TOO_HIGH,
    })
  }
})

export type CreateTaxDto = z.input<typeof createTaxSchema>

// Modification partielle : seuls les champs envoyés changent. Au moins un est exigé. Quand le type et la
// valeur arrivent ensemble, ils sont contrôlés ici ; quand un seul arrive, le service le fait avec celui
// de la taxe enregistrée.
export const updateTaxSchema = z
  .object(taxFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )
  .superRefine((tax, ctx) => {
    if (
      tax.type !== undefined &&
      tax.value !== undefined &&
      !isTaxValueValid(tax.type, tax.value)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: TAX_PERCENT_TOO_HIGH,
      })
    }
  })

export type UpdateTaxDto = z.infer<typeof updateTaxSchema>

// Recherche : chaque mot doit se retrouver dans le nom ou dans la description. Filtre `type` : les taxes fixes ou
// les taxes en pourcentage seulement (absent : toutes).
export const listTaxesSchema = paginationSchema.extend({
  search: z.string().trim().max(TAX_SEARCH_MAX_LENGTH).default(""),
  type: z.enum(TAX_TYPES).optional(),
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
