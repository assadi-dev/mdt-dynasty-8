import { readHttpError } from "@/core/http/http-errors"
import { FeaturedPropertiesSchema } from "@/features/featured-properties/dto/schema"

import { FeaturedPropertiesMock } from "../mocks/featured-properties.mock"

// `true` : la section « Nos Biens d'Exception » travaille sur des données fictives (`mocks/featured-properties.mock.ts`),
// sans appeler la route ni la base. **Par défaut, elle lit les vrais biens**, ceux que publie la page « Biens d'exception »
// du back-office : `GET /api/v1/featured-properties` côté navigateur, `FeaturedPropertiesServicesImpl.collections()` côté
// serveur (`featured-properties.server.ts`). Utile pour juger la mise en page quand la base de dev n'en a aucun
// (`NEXT_PUBLIC_USE_FEATURED_PROPERTIES_MOCK=true`).
export const USE_FEATURED_PROPERTIES_MOCK =
  process.env.NEXT_PUBLIC_USE_FEATURED_PROPERTIES_MOCK === "true"

// `GET /api/v1/featured-properties` : **publique** (aucune session), une liste ordonnée de cinq biens au plus.
const FEATURED_PROPERTIES_URL = "/api/v1/featured-properties"

// Appelée par le navigateur (`useFetchFeaturedProperties`). `signal` annule la requête quand TanStack Query n'en a plus
// besoin. Avec le mock, la voie du réseau est celle du fichier : les deux renvoient la même forme.
//
// Côté serveur, `SelectionSection` ne passe pas par ici (une URL relative ne s'y résout pas) : elle appelle
// `loadFeaturedProperties` (`featured-properties.server.ts`).
export const fetchFeaturedPropertiesApi = async (signal?: AbortSignal) => {
  if (USE_FEATURED_PROPERTIES_MOCK) return FeaturedPropertiesMock.collections()
  const response = await fetch(FEATURED_PROPERTIES_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return FeaturedPropertiesSchema.parse(await response.json())
}
