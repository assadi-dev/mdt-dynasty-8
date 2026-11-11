import { readHttpError } from "@/core/http/http-errors"
import { CatalogPropertyDetailSchema } from "@/features/properties/dto/schema"

// `GET /api/v1/property/[id]/catalog` : **publique** (aucune session), la fiche publique d'un bien catalogué. 404 (`NotFound`)
// pour un id mal formé, inconnu, ou un bien supprimé, hors ligne ou sans photo : ces cas ne se distinguent pas.
const catalogPropertyUrl = (id: string) =>
  `/api/v1/property/${encodeURIComponent(id)}/catalog`

// Appelée par le navigateur (`useFetchCatalogProperty`), quand la donnée préchargée par `page.tsx` est périmée. `signal`
// annule la requête quand TanStack Query n'en a plus besoin. La réponse est validée par le schéma de la feature ; une
// erreur est typée (`readHttpError` : 404 → `NotFound`), ce qui permet à la page d'afficher « introuvable ».
//
// Côté serveur, `page.tsx` ne passe pas par ici (une URL relative ne s'y résout pas) : il appelle `loadCatalogProperty`
// (`catalog-property.server.ts`).
export const fetchCatalogPropertyApi = async (
  id: string,
  signal?: AbortSignal
) => {
  const response = await fetch(catalogPropertyUrl(id), { signal })
  if (!response.ok) throw await readHttpError(response)
  return CatalogPropertyDetailSchema.parse(await response.json())
}
