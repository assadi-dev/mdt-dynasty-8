import { z } from "zod"

import {
  DEFAULT_ORDER_BY,
  paginatedSchema,
  paginationSchema,
} from "@/core/params"

export const PROPERTY_CATEGORY_NAME_MAX_LENGTH = 60
export const PROPERTY_CATEGORY_SEARCH_MAX_LENGTH = 100
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_PROPERTY_CATEGORIES_MAX = 100

// Colonnes sur lesquelles la liste se trie.
export const PROPERTY_CATEGORY_SORT_FIELDS = [
  "name",
  "createdAt",
  "updatedAt",
] as const

// Catégorie de bien telle qu'elle circule dans l'app. Les dates arrivent en texte ISO quand
// le front lit l'API : `coerce` les relit en `Date`.
export const PropertyCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  isVisible: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type PropertyCategory = z.infer<typeof PropertyCategorySchema>

// Une catégorie de bien **telle que le catalogue public la lit** : son identifiant (la valeur du filtre `categoryId` de
// la liste des biens) et son nom, rien de plus (ni visibilité, ni dates). La route est ouverte à tout visiteur, comme
// celle des types visibles.
export const PublicPropertyCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
})

export type PublicPropertyCategory = z.infer<
  typeof PublicPropertyCategorySchema
>

// Réponse de `GET /property-categories/visible` : **une liste ordonnée par nom, pas une page**. Les catégories visibles
// sont peu nombreuses et se lisent d'un coup.
export const PublicPropertyCategoriesSchema = z.array(
  PublicPropertyCategorySchema
)

export type PublicPropertyCategories = z.infer<
  typeof PublicPropertyCategoriesSchema
>

// Réponse de `GET /property-categories` que le front valide.
export const PropertyCategoryCollectionSchema = paginatedSchema(
  PropertyCategorySchema
)

// Résultat de la suppression de plusieurs catégories, catégorie par catégorie : les ids
// traités, et pour chaque échec son id et sa raison (un message écrit pour l'utilisateur).
export const DeleteManyPropertyCategoriesResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type DeleteManyPropertyCategoriesResult = z.infer<
  typeof DeleteManyPropertyCategoriesResultSchema
>

export const propertyCategoryIdSchema = z
  .string()
  .trim()
  .min(1, "Catégorie de bien introuvable.")

// Sans valeurs par défaut : `updatePropertyCategorySchema` en dérive, et un défaut y écraserait en base un champ
// que l'appelant n'a pas envoyé.
const propertyCategoryFields = {
  name: z
    .string()
    .trim()
    .min(1, "Saisissez le nom de la catégorie.")
    .max(
      PROPERTY_CATEGORY_NAME_MAX_LENGTH,
      `Trop long (${PROPERTY_CATEGORY_NAME_MAX_LENGTH} caractères au plus).`
    ),
  isVisible: z.boolean("Indiquez si la catégorie est visible."),
}

// Le formulaire de création reprend ce schéma. La visibilité peut manquer : elle vaut `true`.
// `CreatePropertyCategoryDto` est ce que l'appelant fournit.
export const createPropertyCategorySchema = z.object({
  ...propertyCategoryFields,
  isVisible: propertyCategoryFields.isVisible.default(true),
})

export type CreatePropertyCategoryDto = z.input<
  typeof createPropertyCategorySchema
>

// Modification partielle : seuls les champs envoyés changent. Au moins un est exigé.
export const updatePropertyCategorySchema = z
  .object(propertyCategoryFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdatePropertyCategoryDto = z.infer<
  typeof updatePropertyCategorySchema
>

// Recherche : chaque mot doit se retrouver dans le nom.
export const listPropertyCategoriesSchema = paginationSchema.extend({
  search: z
    .string()
    .trim()
    .max(PROPERTY_CATEGORY_SEARCH_MAX_LENGTH)
    .default(""),
  orderBy: z.enum(PROPERTY_CATEGORY_SORT_FIELDS).default(DEFAULT_ORDER_BY),
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListPropertyCategoriesQuery` est la
// valeur validée, défauts appliqués, que les repositories reçoivent.
export type ListPropertyCategoriesDto = z.input<
  typeof listPropertyCategoriesSchema
>
export type ListPropertyCategoriesQuery = z.infer<
  typeof listPropertyCategoriesSchema
>

// Même forme pour toute action multiple (suppression, visibilité) : les ids traités, et pour chaque échec son
// id et sa raison.
export const ManyPropertyCategoriesResultSchema =
  DeleteManyPropertyCategoriesResultSchema
export type ManyPropertyCategoriesResult = DeleteManyPropertyCategoriesResult

// La sélection d'une action multiple : 1 à `DELETE_MANY_PROPERTY_CATEGORIES_MAX` identifiants.
const manyPropertyCategoryIdsSchema = z
  .array(propertyCategoryIdSchema)
  .min(1, "Sélectionnez au moins une catégorie de bien.")
  .max(
    DELETE_MANY_PROPERTY_CATEGORIES_MAX,
    `Pas plus de ${DELETE_MANY_PROPERTY_CATEGORIES_MAX} catégories de bien à la fois.`
  )
  // Un identifiant coché deux fois ne compte qu'une fois.
  .transform((ids) => [...new Set(ids)])

export const deleteManyPropertyCategoriesSchema = z.object({
  ids: manyPropertyCategoryIdsSchema,
})

export type DeleteManyPropertyCategoriesDto = z.input<
  typeof deleteManyPropertyCategoriesSchema
>

// Rendre plusieurs catégories visibles dans le catalogue (`isVisible: true`) ou les masquer (`false`).
export const setVisibilityManyPropertyCategoriesSchema = z.object({
  ids: manyPropertyCategoryIdsSchema,
  isVisible: z.boolean("Indiquez si les catégories sont visibles."),
})

export type SetVisibilityManyPropertyCategoriesDto = z.input<
  typeof setVisibilityManyPropertyCategoriesSchema
>

// Le fichier d'amorçage des catégories (`data/property_categories.json`, lu par `pnpm db:seed`) : une liste
// `[{ "name": "Garage", "is_visible": true }]`, le nom en snake_case de la base d'origine. Chaque entrée devient une
// catégorie à créer ; `is_visible` manquant vaut « visible ». `PropertyCategorySeedFile` est ce que le seed lit.
export const propertyCategorySeedFileSchema = z
  .array(z.object({ name: z.string(), is_visible: z.boolean().optional() }))
  .min(1, "Aucune catégorie dans le fichier d'amorçage.")
  .transform((records): CreatePropertyCategoryDto[] =>
    records.map(({ name, is_visible }) =>
      is_visible === undefined ? { name } : { name, isVisible: is_visible }
    )
  )
  .pipe(z.array(createPropertyCategorySchema))

export type PropertyCategorySeedFile = z.input<
  typeof propertyCategorySeedFileSchema
>
