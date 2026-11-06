import { readHttpError } from "@/core/http/http-errors"
import {
  CatalogPropertyCollectionSchema,
  type ListCatalogPropertiesDto,
} from "@/features/properties/dto/schema"
import { toQueryString } from "@/lib/query-string"

// `GET /api/v1/properties/catalog` : **publique** (aucune session), une page du catalogue — les biens en ligne avec une
// photo, en projection publique —, avec le total des résultats et celui des disponibles.
const CATALOG_URL = "/api/v1/properties/catalog"

// Appelée par le navigateur (`useFetchCatalogPropertyInfiniteCollection`), page par page. `signal` annule la requête
// quand TanStack Query n'en a plus besoin. La réponse est validée par le schéma de la feature.
//
// Côté serveur, `page.tsx` ne passe pas par ici (une URL relative ne s'y résout pas) : il appelle
// `loadCatalogProperties` (`catalog-properties.server.ts`).
export const fetchCatalogPropertyCollectionApi = async (
  query: ListCatalogPropertiesDto,
  signal?: AbortSignal
) => {
  const search = toQueryString(query)
  const response = await fetch(search ? `${CATALOG_URL}?${search}` : CATALOG_URL, {
    signal,
  })
  if (!response.ok) throw await readHttpError(response)
  return CatalogPropertyCollectionSchema.parse(await response.json())
}
