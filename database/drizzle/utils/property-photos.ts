import { and, eq, exists, isNull, type AnyColumn } from "drizzle-orm"

import { db } from "../index"
import { medias } from "../schemas/medias"
import { propertyPhotos } from "../schemas/property-photos"

// Une photo de bien est **active** quand elle n'est pas retirée (suppression douce de `property_photos`) et que son
// média n'est pas supprimé. C'est la seule définition de « photo active », partagée par la feature `property-photos`
// (photos d'un bien, couvertures, photo publique) et par le catalogue public de `properties` (un bien catalogué a au
// moins une photo active). La requête doit joindre `medias` sur `property_photos.media_id`.
export const activePropertyPhoto = and(
  isNull(propertyPhotos.deletedAt),
  isNull(medias.deletedAt)
)

// Le bien de cette colonne (`properties.id`) a-t-il au moins une photo active ? Une sous-requête `exists`, à poser dans
// le `where` d'une lecture des biens : la page et son total restent une seule requête chacun, sans lire les photos.
export function hasActivePropertyPhoto(propertyId: AnyColumn) {
  return exists(
    db
      .select({ id: propertyPhotos.id })
      .from(propertyPhotos)
      .innerJoin(medias, eq(medias.id, propertyPhotos.mediaId))
      .where(and(eq(propertyPhotos.propertyId, propertyId), activePropertyPhoto))
  )
}
