import { readHttpError } from "@/core/http/http-errors"
import { FeaturedPropertiesSchema } from "@/features/featured-properties/dto/schema"

import {
  FeaturedPropertiesMock,
  USE_FEATURED_PROPERTIES_MOCK,
} from "../mocks/featured-properties.mock"

// `GET /api/v1/featured-properties` : **publique** (aucune session), une liste ordonnée de cinq biens au plus.
// Tant que la route n'existe pas, `USE_FEATURED_PROPERTIES_MOCK` (vrai par défaut) la remplace par
// `mocks/featured-properties.mock.ts` ; les deux voies renvoient la même forme.
const FEATURED_PROPERTIES_URL = "/api/v1/featured-properties"

// `signal` annule la requête quand TanStack Query n'en a plus besoin.
//
// Appelée aussi par `page.tsx` (préchargement côté serveur) : sur le mock, cela marche tel quel ; sur la vraie
// route, l'URL relative ne se résout pas côté serveur, `page.tsx` appellera alors directement
// `FeaturedPropertiesServicesImpl.collections()`.
export const fetchFeaturedPropertiesApi = async (signal?: AbortSignal) => {
  if (USE_FEATURED_PROPERTIES_MOCK) return FeaturedPropertiesMock.collections()
  const response = await fetch(FEATURED_PROPERTIES_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return FeaturedPropertiesSchema.parse(await response.json())
}
