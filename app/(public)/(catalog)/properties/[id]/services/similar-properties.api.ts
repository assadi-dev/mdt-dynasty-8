import { readHttpError } from "@/core/http/http-errors"
import { CatalogSimilarPropertiesSchema } from "@/features/properties/dto/schema"

// `GET /api/v1/property/[id]/catalog/similar` : **publique** (aucune session), les biens similaires d'un bien — 5 cartes du
// catalogue au plus (`CatalogProperty`, celle de `PropertyGalleryCard`) : la même catégorie ou le même type, en ligne,
// disponibles ou non. 404 (`NotFound`) quand le bien lui-même n'est pas lisible.
const similarPropertiesUrl = (id: string) =>
  `/api/v1/property/${encodeURIComponent(id)}/catalog/similar`

// Appelée par le navigateur (`useFetchSimilarProperties`), quand la liste préchargée par `page.tsx` est périmée. `signal`
// annule la requête quand TanStack Query n'en a plus besoin. La réponse est validée par le schéma de la feature ; une
// erreur est typée (`readHttpError`).
//
// Côté serveur, `page.tsx` ne passe pas par ici (une URL relative ne s'y résout pas) : il appelle `loadSimilarProperties`
// (`similar-properties.server.ts`).
export const fetchSimilarPropertiesApi = async (
  id: string,
  signal?: AbortSignal
) => {
  const response = await fetch(similarPropertiesUrl(id), { signal })
  if (!response.ok) throw await readHttpError(response)
  return CatalogSimilarPropertiesSchema.parse(await response.json())
}
