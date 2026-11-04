import { z } from "zod"

// La section « Galerie » de l'accueil du catalogue public (maquette `WMevK`) montre les catégories de la page
// « Galerie » du back-office (`maquette/decisions/bo-galerie.md`) : au plus 5 catégories, chacune avec quelques-uns de
// ses biens. L'accueil n'en montre que `GALLERY_PROPERTIES_SHOWN` par catégorie : « Tout voir » mène au catalogue
// complet (`/properties`) pour les autres.
export const GALLERY_CATEGORIES_MAX = 5
export const GALLERY_PROPERTIES_SHOWN = 4

// L'état d'un bien sur sa carte : `available` (pastille or), `reserved` et `rented` (pastille rouge, photo en noir et
// blanc). Le back-office ne connaît aujourd'hui que `isAvailable` ; la raison de l'indisponibilité viendra des
// transactions (cf. `maquette/decisions/catalogue-biens.md` §7).
export const GALLERY_PROPERTY_STATUSES = [
  "available",
  "reserved",
  "rented",
] as const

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
// - `availableCount` : le nombre de biens **disponibles** de la catégorie (« 24 biens disponibles »), tous les biens
//   et non les seuls `properties` montrés.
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
