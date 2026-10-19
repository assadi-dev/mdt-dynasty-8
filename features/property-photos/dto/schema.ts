import { z } from "zod"

// Plafond technique du nombre de photos d'un bien : borne la taille d'une requête et d'une page de
// liste. Pas une règle métier de la maquette : à confirmer.
export const PROPERTY_PHOTOS_MAX = 30
// Une photo retirée se restaure pendant ce nombre de jours. Au-delà elle reste retirée (aucune purge
// pour l'instant : elle viendra avec la feature `storage`).
export const PROPERTY_PHOTO_RETENTION_DAYS = 30

// Une photo d'un bien, telle qu'elle circule dans l'app. Son `id` est celui du **média** (table
// `medias`) : un média ne figure qu'une fois parmi les photos actives d'un bien. `isCover` : la
// couverture du bien (une seule par bien, pas forcément la première). `position` : le rang d'affichage,
// 1 = en premier.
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

// Une photo à l'ajout d'un bien (formulaire de création) : l'id du média que l'envoi a créé, et
// `isCover` si c'est la couverture. Le nom et l'aperçu local ne servent qu'à l'écran, le service les
// ignore.
export const PropertyPhotoInputSchema = z.object({
  id: propertyPhotoIdSchema,
  name: z.string().optional(),
  url: z.string().optional(),
  isCover: z.boolean().optional(),
})

export type PropertyPhotoInput = z.infer<typeof PropertyPhotoInputSchema>

export const ONE_COVER_ONLY = "Une seule photo peut être la couverture."

// Des photos à ajouter, dans l'ordre voulu : un id répété ne compte qu'une fois (le premier rang gagne,
// et la photo est la couverture si l'une de ses occurrences l'est). Une seule couverture au plus.
export const photoInputsSchema = z
  .array(PropertyPhotoInputSchema)
  .min(1, "Ajoutez au moins une photo.")
  .max(
    PROPERTY_PHOTOS_MAX,
    `Pas plus de ${PROPERTY_PHOTOS_MAX} photos à la fois.`
  )
  .transform((photos) => {
    const byId = new Map<string, PropertyPhotoInput>()
    for (const photo of photos) {
      const known = byId.get(photo.id)
      if (known) known.isCover = known.isCover || photo.isCover
      else byId.set(photo.id, { ...photo })
    }
    return [...byId.values()]
  })
  .refine((photos) => photos.filter((photo) => photo.isCover).length <= 1, {
    message: ONE_COVER_ONLY,
  })

// Ajoute des photos à la suite de celles du bien. Celle marquée `isCover` devient la couverture ; sans
// elle, le bien garde la sienne, ou prend la première photo ajoutée s'il n'en a pas.
export const attachPropertyPhotosSchema = z.object({
  photos: photoInputsSchema,
})

export type AttachPropertyPhotosDto = z.input<typeof attachPropertyPhotosSchema>

// Des ids de médias, dans l'ordre voulu : un id répété ne compte qu'une fois (le premier rang gagne).
const mediaIdsSchema = z
  .array(propertyPhotoIdSchema)
  .min(1, "Sélectionnez au moins une photo.")
  .max(
    PROPERTY_PHOTOS_MAX,
    `Pas plus de ${PROPERTY_PHOTOS_MAX} photos à la fois.`
  )
  .transform((ids) => [...new Set(ids)])

// L'ordre des photos : toutes celles du bien, dans le nouvel ordre.
export const reorderPropertyPhotosSchema = z.object({ ids: mediaIdsSchema })

export type ReorderPropertyPhotosDto = z.input<
  typeof reorderPropertyPhotosSchema
>
