import { z } from "zod"

// Plafond technique du nombre de photos d'un bien : borne la taille d'une requête et d'une page de
// liste. Pas une règle métier de la maquette : à confirmer.
export const PROPERTY_PHOTOS_MAX = 30
// Les photos que l'éditeur accepte : JPG, PNG et **WebP**, **800 Ko au plus** par photo (11/11/2026 : la maquette de
// l'étape 4 disait « JPG · PNG · 500 Ko maximum par photo »). Seul l'éditeur les applique (Uppy) ; le serveur de réception
// accepte déjà ces trois formats (`UPLOAD_MIME_TYPES`, `features/uploads`), qui en accepte aussi d'autres que le formulaire
// des biens ne propose pas, et son plafond est plus haut (5 Mo).
export const PROPERTY_PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const
export const PROPERTY_PHOTO_MAX_SIZE = 800 * 1024
// Une photo retirée se restaure pendant ce nombre de jours. Au-delà elle reste retirée (aucune purge
// pour l'instant : elle viendra avec la feature `storage`).
export const PROPERTY_PHOTO_RETENTION_DAYS = 30

// Une photo d'un bien, telle qu'elle circule dans l'app. Son `id` est celui du **média** (table
// `medias`) : un média ne figure qu'une fois parmi les photos actives d'un bien. `position` : le rang
// d'affichage, 1 = en premier — et la **première photo est la couverture du bien** (pas de champ à
// part). `url` : l'adresse de l'image, `/api/v1/media?key=…` (`toMediaUrl`, `lib/media-url.ts`) ; absente,
// l'UI n'a que le nom.
export const PropertyPhotoSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: z.number().int().min(1),
  url: z.string().optional(),
})

export type PropertyPhoto = z.infer<typeof PropertyPhotoSchema>

export const PropertyPhotoListSchema = z.array(PropertyPhotoSchema)

const PHOTO_NOT_FOUND = "Photo introuvable."

// L'identifiant d'une photo : celui de son média.
export const propertyPhotoIdSchema = z.string().trim().min(1, PHOTO_NOT_FOUND)

// Une photo à l'ajout d'un bien (formulaire de création) : l'id du média que l'envoi a créé, dans
// l'ordre voulu (la première sera la couverture). Le nom et l'aperçu local ne servent qu'à l'écran, le
// service les ignore.
export const PropertyPhotoInputSchema = z.object({
  id: propertyPhotoIdSchema,
  name: z.string().optional(),
  url: z.string().optional(),
})

export type PropertyPhotoInput = z.infer<typeof PropertyPhotoInputSchema>

// Des ids de médias, dans l'ordre voulu : un id répété ne compte qu'une fois (le premier rang gagne).
const mediaIdsSchema = z
  .array(propertyPhotoIdSchema)
  .min(1, "Sélectionnez au moins une photo.")
  .max(
    PROPERTY_PHOTOS_MAX,
    `Pas plus de ${PROPERTY_PHOTOS_MAX} photos à la fois.`
  )
  .transform((ids) => [...new Set(ids)])

// Ajoute des photos à la suite de celles du bien (si le bien n'en a pas, la première ajoutée devient
// sa couverture).
export const attachPropertyPhotosSchema = z.object({ mediaIds: mediaIdsSchema })

export type AttachPropertyPhotosDto = z.input<typeof attachPropertyPhotosSchema>

// Les photos du bien telles que l'éditeur les veut à l'enregistrement : la liste **entière**, dans l'ordre
// (la première est la couverture). Un média déjà parmi les photos garde sa place dans la liste, un média
// qui n'y figure plus est retiré (suppression douce), un nouveau est ajouté.
export const replacePropertyPhotosSchema = z.object({
  mediaIds: mediaIdsSchema,
})

export type ReplacePropertyPhotosDto = z.input<
  typeof replacePropertyPhotosSchema
>

// L'ordre des photos : toutes celles du bien, dans le nouvel ordre. La première est la couverture.
export const reorderPropertyPhotosSchema = z.object({ ids: mediaIdsSchema })

export type ReorderPropertyPhotosDto = z.input<
  typeof reorderPropertyPhotosSchema
>
