import { z } from "zod"

import { PROPERTY_CHEST_TYPES } from "@/features/properties/dto/schema"

// La section « Nos Biens d'Exception » du catalogue public montre au plus cinq biens
// (maquette `M7QSV4`, `maquette/decisions/bo-biens-exception.md`). La table le garantit aussi
// (`database/drizzle/schemas/featured-properties.ts`).
export const FEATURED_PROPERTIES_MAX = 5

// Un bien d'exception **tel que le catalogue public le lit** : une projection publique d'un bien en
// ligne. Ni prix, ni coordonnées, ni état interne du bien : ce que la section affiche, et rien de
// plus (la route est ouverte à tout visiteur, comme `GET /api/v1/decorators`).
//
// - `tagline` : l'accroche du bien (50 caractères au plus), le texte de la grande carte ;
// - `address` : l'adresse du bien, dont la grande carte n'affiche que le secteur (`toSector`) ; `null` sans adresse ;
// - `chestType` / `chestCapacity` : la pastille « Coffre 350 kg » (masquée sans coffre) ;
// - `coverUrl` : l'adresse de la couverture (`/api/v1/media?key=`), `null` sans photo.
export const FeaturedPropertySchema = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string(),
  address: z.string().nullable(),
  isFurnished: z.boolean(),
  chestType: z.enum(PROPERTY_CHEST_TYPES),
  chestCapacity: z.number().int().min(0),
  coverUrl: z.string().nullable(),
})

export type FeaturedProperty = z.infer<typeof FeaturedPropertySchema>

// La réponse de `GET /api/v1/featured-properties` : **une liste ordonnée, pas une page**. L'ordre est
// celui du back-office : le premier est la grande carte, les 2ᵉ et 3ᵉ forment la colonne de gauche, les
// 4ᵉ et 5ᵉ celle de droite.
export const FeaturedPropertiesSchema = z
  .array(FeaturedPropertySchema)
  .max(FEATURED_PROPERTIES_MAX)

export type FeaturedProperties = z.infer<typeof FeaturedPropertiesSchema>

// **Le back-office** (`GET /api/v1/featured-properties/manage`) : les biens placés, hors ligne et sans photo compris, pour
// que la page les signale. L'ordre de la liste est l'ordre d'affichage.
export const ManagedFeaturedPropertySchema = FeaturedPropertySchema.extend({
  isOnline: z.boolean(),
  isAvailable: z.boolean(),
})

export type ManagedFeaturedProperty = z.infer<
  typeof ManagedFeaturedPropertySchema
>

export const ManagedFeaturedPropertiesSchema = z
  .array(ManagedFeaturedPropertySchema)
  .max(FEATURED_PROPERTIES_MAX)

export type ManagedFeaturedProperties = z.infer<
  typeof ManagedFeaturedPropertiesSchema
>

// **Les choix de la page du back-office** (`GET /api/v1/featured-properties/options`), sous la seule permission
// `manage-property-exceptions:read` :
//
// - `categories` et `types` : les listes de filtres, **visibles seulement** (`isVisible`), de A à Z ;
// - `properties` : les biens **en ligne**, de A à Z, avec leur catégorie et leur type (`null` sans type). Un bien dont la
//   catégorie ou le type sont masqués reste proposé, sous « Toutes catégories » et « Tous les types ». Un bien sans photo
//   (`coverUrl` à `null`) reste listé, grisé et non sélectionnable.
export const FeaturedPropertyFilterSchema = z.object({
  id: z.string(),
  name: z.string(),
})

export const FeaturedPropertyOptionSchema = FeaturedPropertySchema.extend({
  typeId: z.string().nullable(),
  categoryId: z.string(),
  isAvailable: z.boolean(),
})

export const FeaturedPropertyOptionsSchema = z.object({
  categories: z.array(FeaturedPropertyFilterSchema),
  types: z.array(FeaturedPropertyFilterSchema),
  properties: z.array(FeaturedPropertyOptionSchema),
})

export type FeaturedPropertyFilter = z.infer<
  typeof FeaturedPropertyFilterSchema
>
export type FeaturedPropertyOption = z.infer<
  typeof FeaturedPropertyOptionSchema
>
export type FeaturedPropertyOptions = z.infer<
  typeof FeaturedPropertyOptionsSchema
>

const hasNoDuplicate = (values: string[]) =>
  new Set(values).size === values.length

// « Publier » : **la liste entière**, dans l'ordre d'affichage (`PATCH /api/v1/featured-properties`). Les positions
// découlent de l'ordre : ni trou ni doublon possibles. Une liste vide retire la section de l'accueil.
export const publishFeaturedPropertiesSchema = z.object({
  propertyIds: z
    .array(z.string().trim().min(1, "Bien invalide."))
    .max(
      FEATURED_PROPERTIES_MAX,
      `Pas plus de ${FEATURED_PROPERTIES_MAX} biens d'exception.`
    )
    .refine(hasNoDuplicate, "Un bien ne figure qu'une fois."),
})

export type PublishFeaturedPropertiesDto = z.input<
  typeof publishFeaturedPropertiesSchema
>
export type PublishFeaturedPropertiesData = z.output<
  typeof publishFeaturedPropertiesSchema
>
