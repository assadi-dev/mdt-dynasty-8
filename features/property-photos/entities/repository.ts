// Une photo active d'un bien, lue avec le nom d'origine de son média.
export type PropertyPhotoRow = {
  propertyId: string
  mediaId: string
  name: string
  // La clé du fichier dans le stockage : de quoi écrire l'adresse de la photo (`toMediaUrl`).
  key: string
  position: number
}

// Ce que cette feature sait d'un bien : s'il existe (non supprimé) et s'il est en ligne.
export type PropertyState = {
  id: string
  isOnline: boolean
}

// Une photo retirée en douce, que l'on peut encore restaurer.
export type RemovedPhotoRow = {
  id: string
  mediaId: string
  deletedAt: Date
}

// Les photos retirées (suppression douce) et celles dont le média est supprimé ne sont jamais
// renvoyées comme actives. Ce repository lit aussi les tables `properties` (état du bien) et `medias`
// (existence d'un fichier) : le bien et ses photos forment un seul ensemble, et `medias` n'a pas encore
// de feature.
export interface IPropertyPhotosReadRepository {
  // null si le bien n'existe pas (ou plus).
  findProperty(propertyId: string): Promise<PropertyState | null>
  // Les photos actives d'un bien, dans l'ordre d'affichage.
  findActive(propertyId: string): Promise<PropertyPhotoRow[]>
  // Les photos actives de plusieurs biens (une seule requête), chacun dans l'ordre d'affichage.
  findActiveMany(propertyIds: string[]): Promise<PropertyPhotoRow[]>
  // La couverture (la photo active de rang 1) de chacun des biens, une ligne par bien qui en a une (une seule
  // requête). Un bien sans photo n'y figure pas.
  findCovers(propertyIds: string[]): Promise<PropertyPhotoRow[]>
  // La dernière suppression douce de ce média pour ce bien, ou null.
  findRemoved(
    propertyId: string,
    mediaId: string
  ): Promise<RemovedPhotoRow | null>
  // Parmi `ids`, ceux dont le média existe (non supprimé).
  findExistingMediaIds(ids: string[]): Promise<string[]>
  // Ce média est-il une photo **active** d'un bien **en ligne** (non supprimé) ? C'est ce que montre le
  // catalogue public.
  isPublished(mediaId: string): Promise<boolean>
}

// Chaque méthode est atomique. La couverture n'a pas d'écriture à part : c'est la photo de rang 1.
export interface IPropertyPhotosWriteRepository {
  // Ajoute les médias à la suite, à partir de `firstPosition`.
  attach(input: {
    propertyId: string
    mediaIds: string[]
    firstPosition: number
  }): Promise<void>
  // Suppression douce de la photo active, et les suivantes remontent d'un rang. false si ce média
  // n'est pas une photo active du bien.
  remove(propertyId: string, mediaId: string): Promise<boolean>
  // Pose les rangs 1..n dans l'ordre donné.
  reorder(propertyId: string, mediaIds: string[]): Promise<void>
  // Pose les photos du bien : `mediaIds`, dans l'ordre, sont ses photos actives (rangs 1..n). Celles qui n'y
  // figurent plus sont retirées (suppression douce), les nouvelles ajoutées, les autres changent de rang. Une
  // seule transaction : le bien n'est jamais vu à moitié modifié.
  replace(input: { propertyId: string; mediaIds: string[] }): Promise<void>
  // Remet la photo retirée (`photoId` : sa ligne) parmi les actives, au rang donné. false si elle n'est
  // plus retirée (ou n'existe plus).
  restore(input: {
    propertyId: string
    photoId: string
    position: number
  }): Promise<boolean>
}
