import { z } from "zod"

// La section « Galerie » de l'accueil du catalogue public (maquette `WMevK`) montre les catégories de la page
// « Galerie » du back-office (`maquette/decisions/bo-galerie.md`) : au plus 10 catégories, chacune avec quelques-uns de
// ses biens. L'accueil n'en montre que `GALLERY_PROPERTIES_SHOWN` par catégorie : « Tout voir » mène au catalogue
// complet (`/properties`) pour les autres. Le back-office peut en placer `GALLERY_PROPERTIES_MAX` par catégorie.
export const GALLERY_CATEGORIES_MAX = 10
export const GALLERY_PROPERTIES_MAX = 10
export const GALLERY_PROPERTIES_SHOWN = 4

// L'état d'un bien sur sa carte, **deux états seulement** (décision du 05/11/2026) : `available` (pastille or) ou
// `unavailable` (pastille rouge, photo en noir et blanc). Il se déduit de `properties.isAvailable` ; le catalogue ne
// distingue ni « réservé » ni « loué ».
export const GALLERY_PROPERTY_STATUSES = ["available", "unavailable"] as const

// Un bien de la galerie **tel que le catalogue public le lit** : une projection publique d'un bien en ligne. Ni prix,
// ni coordonnées, ni état interne (la route est ouverte à tout visiteur, comme `GET /api/v1/decorators`).
//
// - `coverUrl` : l'adresse de la couverture (`/api/v1/media?key=`), `null` sans photo.
export const GalleryPropertySchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(GALLERY_PROPERTY_STATUSES),
  coverUrl: z.string().nullable(),
})

export type GalleryProperty = z.infer<typeof GalleryPropertySchema>

// Une catégorie et ses biens, dans l'ordre du back-office.
//
// - `id` : l'id de la catégorie de biens (`property_categories`) ;
// - `availableCount` : le nombre de biens en ligne et **disponibles** de la catégorie (« 24 biens disponibles ») : ceux
//   dont c'est la catégorie (`properties.category_id`) et ceux placés dans sa rangée, et non les seuls `properties` montrés.
export const GalleryCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  availableCount: z.number().int().min(0),
  properties: z.array(GalleryPropertySchema).max(GALLERY_PROPERTIES_SHOWN),
})

export type GalleryCategory = z.infer<typeof GalleryCategorySchema>

// La réponse de `GET /api/v1/gallery` : **une liste ordonnée, pas une page**. Les filtres de la barre de la section
// n'en font pas partie : « Valider » mène au catalogue complet (`/properties`), qui les applique à la liste des biens.
export const GallerySchema = z
  .array(GalleryCategorySchema)
  .max(GALLERY_CATEGORIES_MAX)

export type Gallery = z.infer<typeof GallerySchema>

// **Le back-office** (`GET /api/v1/gallery/manage`) : toutes les catégories de la galerie, masquées comprises, et tous
// leurs biens, hors ligne compris (la page les signale). L'ordre des listes est l'ordre d'affichage.
export const ManagedGalleryPropertySchema = z.object({
  id: z.string(),
  name: z.string(),
  isOnline: z.boolean(),
  isAvailable: z.boolean(),
  coverUrl: z.string().nullable(),
})

export type ManagedGalleryProperty = z.infer<
  typeof ManagedGalleryPropertySchema
>

export const ManagedGalleryCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  isVisible: z.boolean(),
  properties: z.array(ManagedGalleryPropertySchema).max(GALLERY_PROPERTIES_MAX),
})

export type ManagedGalleryCategory = z.infer<
  typeof ManagedGalleryCategorySchema
>

export const ManagedGallerySchema = z
  .array(ManagedGalleryCategorySchema)
  .max(GALLERY_CATEGORIES_MAX)

export type ManagedGallery = z.infer<typeof ManagedGallerySchema>

// **Les choix de la page du back-office** (`GET /api/v1/gallery/options`) : de quoi remplir la galerie, sous la seule
// permission `manage-catalog:read` (la page n'a pas à exiger `property:read` ni `property-category:read`).
//
// - `categories` : toutes les catégories de biens, de A à Z ; la galerie en retient 5 (« Ajouter une catégorie ») et la
//   fenêtre « Ajouter des biens » filtre sur elles ;
// - `properties` : les biens **en ligne**, de A à Z (un bien hors ligne n'a rien à faire sur l'accueil), avec leur
//   catégorie de bien (`categoryId`, obligatoire : tout bien en a une) et l'adresse de leur couverture.
export const GalleryOptionCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
})

export const GalleryOptionPropertySchema = ManagedGalleryPropertySchema.omit({
  isOnline: true,
}).extend({
  categoryId: z.string(),
})

export const GalleryOptionsSchema = z.object({
  categories: z.array(GalleryOptionCategorySchema),
  properties: z.array(GalleryOptionPropertySchema),
})

export type GalleryOptionCategory = z.infer<typeof GalleryOptionCategorySchema>
export type GalleryOptionProperty = z.infer<typeof GalleryOptionPropertySchema>
export type GalleryOptions = z.infer<typeof GalleryOptionsSchema>

const hasNoDuplicate = (values: string[]) =>
  new Set(values).size === values.length

const publishGalleryCategorySchema = z.object({
  categoryId: z.string().trim().min(1, "Catégorie invalide."),
  isVisible: z.boolean().default(true),
  propertyIds: z
    .array(z.string().trim().min(1, "Bien invalide."))
    .max(
      GALLERY_PROPERTIES_MAX,
      `Pas plus de ${GALLERY_PROPERTIES_MAX} biens par catégorie.`
    )
    .refine(hasNoDuplicate, "Un bien ne figure qu'une fois par catégorie."),
})

// « Publier la galerie » : **la galerie entière**, dans l'ordre d'affichage (`PATCH /api/v1/gallery`). Ce qui n'y figure
// plus en sort. Une liste vide vide la galerie ; une catégorie peut n'avoir encore aucun bien.
export const publishGallerySchema = z.object({
  categories: z
    .array(publishGalleryCategorySchema)
    .max(
      GALLERY_CATEGORIES_MAX,
      `Pas plus de ${GALLERY_CATEGORIES_MAX} catégories dans la galerie.`
    )
    .refine(
      (categories) =>
        hasNoDuplicate(categories.map((category) => category.categoryId)),
      "Une catégorie ne figure qu'une fois dans la galerie."
    ),
})

export type PublishGalleryDto = z.input<typeof publishGallerySchema>
export type PublishGalleryData = z.output<typeof publishGallerySchema>
