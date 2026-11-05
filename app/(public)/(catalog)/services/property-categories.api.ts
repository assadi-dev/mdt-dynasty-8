import { readHttpError } from "@/core/http/http-errors"
import { PublicPropertyCategoriesSchema } from "@/features/property-categories/dto/schema"

// `GET /api/v1/property-categories/visible` : **publique** (aucune session), les catégories de biens visibles dans
// l'ordre du nom, réduites à `{ id, name }`. C'est la vraie route, pas un mock : la liste vient de la base.
const VISIBLE_PROPERTY_CATEGORIES_URL = "/api/v1/property-categories/visible"

// `signal` annule la requête quand TanStack Query n'en a plus besoin. Côté serveur (`GallerySection`), l'URL relative
// ne se résout pas : la section appelle directement `PropertyCategoriesServicesImpl.visible()` pour précharger.
export const fetchVisiblePropertyCategoriesApi = async (
  signal?: AbortSignal
) => {
  const response = await fetch(VISIBLE_PROPERTY_CATEGORIES_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return PublicPropertyCategoriesSchema.parse(await response.json())
}
