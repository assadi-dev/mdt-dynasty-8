import { GalleryServicesImpl } from "@/features/gallery/services"

import { fetchGalleryApi, USE_GALLERY_MOCK } from "./gallery.api"

// La lecture de la galerie **côté serveur**, pour le préchargement de `GallerySection` : une URL relative
// (`/api/v1/gallery`) ne se résout pas ici, on appelle donc le service directement, la vraie lecture en base (les
// catégories visibles de la galerie, avec leurs premiers biens en ligne). Ce fichier n'est importé que par la section (un
// composant serveur) : il ne doit jamais l'être par un hook ou un composant client, le service tire l'accès à la base dans
// le navigateur. Avec le mock, rien n'est lu en base : la voie du fichier.
export function loadGallery() {
  if (USE_GALLERY_MOCK) return fetchGalleryApi()
  return GalleryServicesImpl.collections()
}
