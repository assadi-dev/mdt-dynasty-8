import { readHttpError } from "@/core/http/http-errors"
import { GallerySchema } from "@/features/gallery/dto/schema"

import { GalleryMock } from "../mocks/gallery.mock"

// `true` : la section « Explorer par Catégorie » travaille sur des données fictives (`mocks/gallery.mock.ts`, trois
// catégories de quatre biens), sans appeler la route ni la base. **Par défaut, elle lit la vraie galerie**, celle que publie
// la page Catalogue du back-office : `GET /api/v1/gallery` côté navigateur, `GalleryServicesImpl.collections()` côté serveur
// (`gallery.server.ts`). Utile pour juger la mise en page quand la galerie de la base de dev est vide ou incomplète
// (`NEXT_PUBLIC_USE_GALLERY_MOCK=true`).
export const USE_GALLERY_MOCK =
  process.env.NEXT_PUBLIC_USE_GALLERY_MOCK === "true"

// `GET /api/v1/gallery` : **publique** (aucune session), les catégories visibles de la galerie avec leurs premiers biens en
// ligne (quatre au plus), dans l'ordre du back-office.
const GALLERY_URL = "/api/v1/gallery"

// Appelée par le navigateur (`useFetchGallery`). `signal` annule la requête quand TanStack Query n'en a plus besoin. Avec
// le mock, la voie du réseau est celle du fichier : les deux renvoient la même forme.
//
// Côté serveur, `GallerySection` ne passe pas par ici (une URL relative ne s'y résout pas) : elle appelle `loadGallery`
// (`gallery.server.ts`).
export const fetchGalleryApi = async (signal?: AbortSignal) => {
  if (USE_GALLERY_MOCK) return GalleryMock.collections()
  const response = await fetch(GALLERY_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return GallerySchema.parse(await response.json())
}
