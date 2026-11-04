import { readHttpError } from "@/core/http/http-errors"
import { PublicPropertyTypesSchema } from "@/features/property-types/dto/schema"

// `GET /api/v1/property-types/visible` : **publique** (aucune session), les types de biens visibles dans l'ordre
// d'affichage du back-office, réduits à `{ id, name }`. C'est la vraie route, pas un mock : la liste vient de la base.
const VISIBLE_PROPERTY_TYPES_URL = "/api/v1/property-types/visible"

// `signal` annule la requête quand TanStack Query n'en a plus besoin. Côté serveur (`GallerySection`), l'URL relative
// ne se résout pas : la section appelle directement `PropertyTypesServicesImpl.visible()` pour précharger.
export const fetchVisiblePropertyTypesApi = async (signal?: AbortSignal) => {
  const response = await fetch(VISIBLE_PROPERTY_TYPES_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return PublicPropertyTypesSchema.parse(await response.json())
}
