import { readHttpError } from "@/core/http/http-errors"
import {
  FeaturedPropertyOptionsSchema,
  ManagedFeaturedPropertiesSchema,
  type PublishFeaturedPropertiesDto,
} from "@/features/featured-properties/dto/schema"

// Les routes des biens d'exception (`app/api/v1/(featured-properties)`) : la lecture du back-office, les choix de la page
// et la publication, qui remplace toute la liste.
const FEATURED_PROPERTIES_URL = "/api/v1/featured-properties"
const MANAGE_URL = "/api/v1/featured-properties/manage"
const OPTIONS_URL = "/api/v1/featured-properties/options"

// `manage-property-exceptions:read`. Tous les biens placés, hors ligne et sans photo compris, dans l'ordre. `signal` annule
// la requête quand TanStack Query n'en a plus besoin.
export const fetchManagedFeaturedPropertiesApi = async (
  signal?: AbortSignal
) => {
  const response = await fetch(MANAGE_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return ManagedFeaturedPropertiesSchema.parse(await response.json())
}

// `manage-property-exceptions:read`. Les catégories et les types visibles, et les biens en ligne, de A à Z.
export const fetchFeaturedPropertyOptionsApi = async (signal?: AbortSignal) => {
  const response = await fetch(OPTIONS_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return FeaturedPropertyOptionsSchema.parse(await response.json())
}

// `manage-property-exceptions:update`. La liste entière, dans l'ordre ; l'API répond avec la liste enregistrée.
export const publishFeaturedPropertiesApi = async (
  input: PublishFeaturedPropertiesDto
) => {
  const response = await fetch(FEATURED_PROPERTIES_URL, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return ManagedFeaturedPropertiesSchema.parse(await response.json())
}
