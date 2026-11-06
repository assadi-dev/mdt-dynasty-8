import { readHttpError } from "@/core/http/http-errors"
import {
  PublicDecoratorCollectionSchema,
  type ListCatalogDecoratorsDto,
} from "@/features/decorators/dto/schema"
import { toQueryString } from "@/lib/query-string"

// `GET /api/v1/decorators/catalog` : **publique** (aucune session), une page des décorateurs en projection publique, sans
// coordonnées.
const CATALOG_URL = "/api/v1/decorators/catalog"

// Appelée par le navigateur (`useFetchCatalogDecoratorInfiniteCollection`), page par page. `signal` annule la requête quand
// TanStack Query n'en a plus besoin. La réponse est validée par le schéma de la feature.
//
// Côté serveur, `page.tsx` ne passe pas par ici (une URL relative ne s'y résout pas) : il appelle `loadCatalogDecorators`
// (`catalog-decorators.server.ts`).
export const fetchCatalogDecoratorCollectionApi = async (
  query: ListCatalogDecoratorsDto,
  signal?: AbortSignal
) => {
  const search = toQueryString(query)
  const response = await fetch(
    search ? `${CATALOG_URL}?${search}` : CATALOG_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return PublicDecoratorCollectionSchema.parse(await response.json())
}
