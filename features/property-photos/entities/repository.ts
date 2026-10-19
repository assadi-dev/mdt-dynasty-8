// Une photo active d'un bien, lue avec le nom d'origine de son média et le fait d'être la couverture.
export type PropertyPhotoRow = {
  propertyId: string
  mediaId: string
  name: string
  position: number
  isCover: boolean
}

// Ce que cette feature sait d'un bien : s'il existe (non supprimé), s'il est en ligne, sa couverture.
export type PropertyState = {
  id: string
  isOnline: boolean
  coverMediaId: string | null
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
  // La dernière suppression douce de ce média pour ce bien, ou null.
  findRemoved(
    propertyId: string,
    mediaId: string
  ): Promise<RemovedPhotoRow | null>
  // Parmi `ids`, ceux dont le média existe (non supprimé).
  findExistingMediaIds(ids: string[]): Promise<string[]>
}

// `coverMediaId` : `undefined` laisse la couverture du bien telle quelle, `null` la retire, un id la
// pose. Cette feature est la seule à écrire `properties.cover_media_id`. Chaque méthode est atomique.
export interface IPropertyPhotosWriteRepository {
  // Ajoute les médias à la suite, à partir de `firstPosition`.
  attach(input: {
    propertyId: string
    mediaIds: string[]
    firstPosition: number
    coverMediaId?: string | null
  }): Promise<void>
  // Suppression douce de la photo active, et les suivantes remontent d'un rang. false si ce média
  // n'est pas une photo active du bien.
  remove(input: {
    propertyId: string
    mediaId: string
    coverMediaId?: string | null
  }): Promise<boolean>
  // Pose les rangs 1..n dans l'ordre donné.
  reorder(propertyId: string, mediaIds: string[]): Promise<void>
  setCover(propertyId: string, mediaId: string | null): Promise<void>
  // Remet la photo retirée (`photoId` : sa ligne) parmi les actives, au rang donné. false si elle n'est
  // plus retirée (ou n'existe plus).
  restore(input: {
    propertyId: string
    photoId: string
    position: number
    coverMediaId?: string | null
  }): Promise<boolean>
  // Supprime pour de bon les photos retirées avant `date`. Renvoie les ids de leurs médias.
  purgeBefore(date: Date): Promise<string[]>
}
