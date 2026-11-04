import { z } from "zod"

import {
  booleanParam,
  DEFAULT_ORDER_BY,
  paginatedSchema,
  paginationSchema,
} from "@/core/params"

export const PROPERTY_TYPE_NAME_MAX_LENGTH = 60
// Borne la position : au-delà, la colonne `integer` de la base déborderait.
export const PROPERTY_TYPE_POSITION_MAX = 9999
export const PROPERTY_TYPE_SEARCH_MAX_LENGTH = 100
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_PROPERTY_TYPES_MAX = 100

// Colonnes sur lesquelles la liste se trie.
export const PROPERTY_TYPE_SORT_FIELDS = [
  "position",
  "name",
  "createdAt",
  "updatedAt",
] as const

// Type de bien tel qu'il circule dans l'app. Les dates arrivent en texte ISO quand le front
// lit l'API : `coerce` les relit en `Date`.
export const PropertyTypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: z.number().int(),
  isVisible: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type PropertyType = z.infer<typeof PropertyTypeSchema>

// Un type de bien **tel que le catalogue public le lit** : son identifiant (la valeur du filtre `typeId` de la liste des
// biens) et son nom, rien de plus (ni position, ni visibilité, ni dates). La route est ouverte à tout visiteur, comme
// `GET /api/v1/decorators`.
export const PublicPropertyTypeSchema = z.object({
  id: z.string(),
  name: z.string(),
})

export type PublicPropertyType = z.infer<typeof PublicPropertyTypeSchema>

// Réponse de `GET /property-types/visible` : **une liste ordonnée, pas une page**. Les types visibles sont peu nombreux
// (une dizaine) et se lisent d'un coup, dans l'ordre d'affichage du back-office.
export const PublicPropertyTypesSchema = z.array(PublicPropertyTypeSchema)

export type PublicPropertyTypes = z.infer<typeof PublicPropertyTypesSchema>

// Réponse de `GET /property-types` que le front valide.
export const PropertyTypeCollectionSchema = paginatedSchema(PropertyTypeSchema)

// Résultat de la suppression de plusieurs types, type par type : les ids traités, et pour
// chaque échec son id et sa raison (un message écrit pour l'utilisateur).
export const DeleteManyPropertyTypesResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type DeleteManyPropertyTypesResult = z.infer<
  typeof DeleteManyPropertyTypesResultSchema
>

export const propertyTypeIdSchema = z
  .string()
  .trim()
  .min(1, "Type de bien introuvable.")

// Sans valeurs par défaut : `updatePropertyTypeSchema` en dérive, et un défaut y écraserait en
// base un champ que l'appelant n'a pas envoyé.
const propertyTypeFields = {
  name: z
    .string()
    .trim()
    .min(1, "Saisissez le nom du type.")
    .max(
      PROPERTY_TYPE_NAME_MAX_LENGTH,
      `Trop long (${PROPERTY_TYPE_NAME_MAX_LENGTH} caractères au plus).`
    ),
  position: z
    .number("Position invalide.")
    .int("Position invalide.")
    .min(1, "Position invalide.")
    .max(PROPERTY_TYPE_POSITION_MAX, "Position invalide."),
  isVisible: z.boolean("Indiquez si le type est visible."),
}

// Le formulaire de création reprend ce schéma. La position et la visibilité peuvent manquer :
// absente, la position est décidée par le service (le type passe en dernier) ; la visibilité
// vaut `true`. `CreatePropertyTypeDto` est ce que l'appelant fournit.
export const createPropertyTypeSchema = z.object({
  ...propertyTypeFields,
  position: propertyTypeFields.position.optional(),
  isVisible: propertyTypeFields.isVisible.default(true),
})

export type CreatePropertyTypeDto = z.input<typeof createPropertyTypeSchema>
// La valeur validée : visibilité toujours présente, position seulement si elle est fournie.
export type CreatePropertyType = z.infer<typeof createPropertyTypeSchema>

// Modification partielle : seuls les champs envoyés changent. Au moins un est exigé.
export const updatePropertyTypeSchema = z
  .object(propertyTypeFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdatePropertyTypeDto = z.infer<typeof updatePropertyTypeSchema>

// Recherche : chaque mot doit se retrouver dans le nom.
export const listPropertyTypesSchema = paginationSchema.extend({
  search: z.string().trim().max(PROPERTY_TYPE_SEARCH_MAX_LENGTH).default(""),
  isVisible: booleanParam("Filtre « visible » invalide.").optional(),
  orderBy: z.enum(PROPERTY_TYPE_SORT_FIELDS).default(DEFAULT_ORDER_BY),
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListPropertyTypesQuery` est la valeur
// validée, défauts appliqués, que les repositories reçoivent.
export type ListPropertyTypesDto = z.input<typeof listPropertyTypesSchema>
export type ListPropertyTypesQuery = z.infer<typeof listPropertyTypesSchema>

// La sélection d'une action multiple : 1 à `DELETE_MANY_PROPERTY_TYPES_MAX` identifiants.
export const deleteManyPropertyTypesSchema = z.object({
  ids: z
    .array(propertyTypeIdSchema)
    .min(1, "Sélectionnez au moins un type de bien.")
    .max(
      DELETE_MANY_PROPERTY_TYPES_MAX,
      `Pas plus de ${DELETE_MANY_PROPERTY_TYPES_MAX} types de bien à la fois.`
    )
    // Un identifiant coché deux fois ne compte qu'une fois.
    .transform((ids) => [...new Set(ids)]),
})

export type DeleteManyPropertyTypesDto = z.input<
  typeof deleteManyPropertyTypesSchema
>
