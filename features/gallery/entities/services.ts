import type {
  Gallery,
  GalleryOptions,
  ManagedGallery,
  PublishGalleryDto,
} from "../dto/schema"

export type GalleryServices = {
  // **Public** : ni session ni permission (la section Galerie de l'accueil). Les catégories visibles qui ont au moins un
  // bien en ligne, dans l'ordre, chacune avec ses `GALLERY_PROPERTIES_SHOWN` premiers biens en ligne.
  collections(): Promise<Gallery>
  // `manage-catalog:read`. Toute la galerie : catégories masquées et biens hors ligne compris.
  manage(): Promise<ManagedGallery>
  // `manage-catalog:read`. De quoi remplir la galerie : les catégories de biens et les biens en ligne, de A à Z.
  options(): Promise<GalleryOptions>
  // `manage-catalog:update`. Remplace toute la galerie par celle reçue, en une transaction, et la renvoie. Lève
  // ValidationError (limites, doublons) et BadRequest (catégorie ou bien inconnus).
  publish(dto: PublishGalleryDto): Promise<ManagedGallery>
}
