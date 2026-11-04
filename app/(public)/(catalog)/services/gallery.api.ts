import { readHttpError } from "@/core/http/http-errors"
import {
  GallerySchema,
  type GalleryQueryDto,
} from "@/features/gallery/dto/schema"
import { toQueryString } from "@/lib/query-string"

import { GalleryMock, USE_GALLERY_MOCK } from "../mocks/gallery.mock"

// `GET /api/v1/gallery?search=&categoryId=&availability=` : **publique** (aucune session), les catégories de la
// galerie avec quelques-uns de leurs biens en ligne. Tant que la route n'existe pas, `USE_GALLERY_MOCK` (vrai par
// défaut) la remplace par `mocks/gallery.mock.ts` ; les deux voies renvoient la même forme.
const GALLERY_URL = "/api/v1/gallery"

// `signal` annule la requête quand TanStack Query n'en a plus besoin.
//
// Appelée aussi par `GallerySection` (préchargement côté serveur) : sur le mock, cela marche tel quel ; sur la vraie
// route, l'URL relative ne se résout pas côté serveur, la section appellera alors directement
// `GalleryServicesImpl.collections()`.
export const fetchGalleryApi = async (
  query: GalleryQueryDto = {},
  signal?: AbortSignal
) => {
  if (USE_GALLERY_MOCK) return GalleryMock.collections(query)
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${GALLERY_URL}?${queryString}` : GALLERY_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return GallerySchema.parse(await response.json())
}
