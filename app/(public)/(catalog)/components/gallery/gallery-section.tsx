import { dehydrate, HydrationBoundary } from "@tanstack/react-query"

import { getQueryClient } from "@/lib/query-client"

import { isCatalogSectionEnabled } from "../../services/catalog-sections.utils"
import { fetchGalleryApi } from "../../services/gallery.api"
import { GALLERY } from "../../services/gallery.queries"
import { GalleryContent } from "./gallery-content"

// La section « Explorer par Catégorie » **en un seul composant** : c'est tout ce que `page.tsx` connaît d'elle, comme
// `SelectionSection`. Pour l'activer ou la désactiver, on la laisse ou on la retire du JSX de la page (ou on change
// son réglage dans `CATALOG_SECTIONS`) : rien d'autre ne parle d'elle, ni préchargement de données, ni requête.
//
// - **Désactivée** : elle ne rend rien et ne lit aucune catégorie (ni HTML, ni lecture de données) ;
// - **Activée** : elle précharge la galerie sans filtre côté serveur (`prefetchQuery` + `HydrationBoundary`) : le HTML
//   reçu contient déjà les catégories (référencement, aucun squelette, aucun saut de mise en page) et le hook client les
//   relit dans le cache sans nouvelle requête. `prefetchQuery` n'échoue jamais : si la lecture rate ici,
//   `GalleryContent` réessaie dans le navigateur.
//
// À la création de la feature `gallery`, `queryFn` appelle directement `GalleryServicesImpl.collections()` (une URL
// relative ne se résout pas côté serveur) ; le hook et la clé ne changent pas.
export async function GallerySection() {
  if (!(await isCatalogSectionEnabled("gallery"))) return null

  const queryClient = getQueryClient()
  await queryClient.prefetchQuery({
    queryKey: GALLERY.collectionPage({}),
    queryFn: () => fetchGalleryApi(),
  })

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <GalleryContent />
    </HydrationBoundary>
  )
}
