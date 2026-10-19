import { z } from "zod"

// Plafond technique du nombre de photos d'un bien : borne la taille d'une requête et d'une page de
// liste. Pas une règle métier de la maquette : à confirmer.
export const PROPERTY_PHOTOS_MAX = 30
// Une photo retirée se restaure pendant ce nombre de jours, puis elle est supprimée pour de bon.
export const PROPERTY_PHOTO_RETENTION_DAYS = 30

// Une photo d'un bien, telle qu'elle circule dans l'app. Son `id` est celui du **média** (table
// `medias`) : un média ne figure qu'une fois parmi les photos actives d'un bien, et la couverture du
// bien (`coverMediaId`) est l'un de ces ids. `position` : le rang d'affichage, 1 = en premier.
// `url` : l'adresse signée, que fournira la feature `storage` (elle n'existe pas encore) ; absente,
// l'UI n'a que le nom.
export const PropertyPhotoSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: z.number().int().min(1),
  isCover: z.boolean(),
  url: z.string().optional(),
})

export type PropertyPhoto = z.infer<typeof PropertyPhotoSchema>

export const PropertyPhotoListSchema = z.array(PropertyPhotoSchema)

const PHOTO_NOT_FOUND = "Photo introuvable."

// L'identifiant d'une photo : celui de son média.
export const propertyPhotoIdSchema = z.string().trim().min(1, PHOTO_NOT_FOUND)

// Une photo à l'ajout d'un bien (formulaire de création) : l'id du média que l'envoi a créé. Le nom et
// l'aperçu local ne servent qu'à l'écran, le service les ignore.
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

// Ajoute des photos à la suite de celles du bien. `coverMediaId` : la couverture à poser ; absente,
// le bien garde la sienne, ou prend la première photo ajoutée s'il n'en a pas.
export const attachPropertyPhotosSchema = z.object({
  mediaIds: mediaIdsSchema,
  coverMediaId: propertyPhotoIdSchema.nullish(),
})

export type AttachPropertyPhotosDto = z.input<typeof attachPropertyPhotosSchema>

// L'ordre des photos : toutes celles du bien, dans le nouvel ordre.
export const reorderPropertyPhotosSchema = z.object({ ids: mediaIdsSchema })

export type ReorderPropertyPhotosDto = z.input<
  typeof reorderPropertyPhotosSchema
>
