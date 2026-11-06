import { FeaturedPropertiesServicesImpl } from "@/features/featured-properties/services"

import {
  fetchFeaturedPropertiesApi,
  USE_FEATURED_PROPERTIES_MOCK,
} from "./featured-properties.api"

// La lecture des biens d'exception **côté serveur**, pour le préchargement de `SelectionSection` : une URL relative ne se
// résout pas ici, on appelle donc le service directement. Ce fichier n'est importé que par la section (un composant
// serveur), jamais par un hook ou un composant client : le service tire l'accès à la base dans le navigateur. Avec le mock,
// rien n'est lu en base.
export function loadFeaturedProperties() {
  if (USE_FEATURED_PROPERTIES_MOCK) return fetchFeaturedPropertiesApi()
  return FeaturedPropertiesServicesImpl.collections()
}
