import type {
  FeaturedProperties,
  FeaturedPropertyOptions,
  ManagedFeaturedProperties,
  PublishFeaturedPropertiesDto,
} from "../dto/schema"

export type FeaturedPropertiesServices = {
  // **Public** : ni session ni permission (la section de l'accueil). Les biens placés, en ligne et avec une photo, dans
  // l'ordre ; un bien écarté laisse sa place au suivant, le premier restant est la grande carte.
  collections(): Promise<FeaturedProperties>
  // `manage-property-exceptions:read`. Tous les biens placés, hors ligne et sans photo compris.
  manage(): Promise<ManagedFeaturedProperties>
  // `manage-property-exceptions:read`. Les filtres visibles (catégories, types) et les biens en ligne.
  options(): Promise<FeaturedPropertyOptions>
  // `manage-property-exceptions:update`. Remplace toute la liste par celle reçue, en une transaction, et la renvoie. Lève
  // ValidationError (limite, doublons) et BadRequest (bien inconnu ; nouveau bien hors ligne ou sans photo).
  publish(dto: PublishFeaturedPropertiesDto): Promise<ManagedFeaturedProperties>
}
