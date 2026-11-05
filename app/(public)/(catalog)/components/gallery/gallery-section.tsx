import { dehydrate, HydrationBoundary } from "@tanstack/react-query"

import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { getQueryClient } from "@/lib/query-client"

import { isCatalogSectionEnabled } from "../../services/catalog-sections.utils"
import { fetchGalleryApi } from "../../services/gallery.api"
import { GALLERY } from "../../services/gallery.queries"
import { VISIBLE_PROPERTY_CATEGORIES } from "../../services/property-categories.queries"
import { VISIBLE_PROPERTY_TYPES } from "../../services/property-types.queries"
import { GalleryContent } from "./gallery-content"

// La section « Explorer par Catégorie » **en un seul composant** : c'est tout ce que `page.tsx` connaît d'elle, comme
// `SelectionSection`. Pour l'activer ou la désactiver, on la laisse ou on la retire du JSX de la page (ou on change
// son réglage dans `CATALOG_SECTIONS`) : rien d'autre ne parle d'elle, ni préchargement de données, ni requête.
//
// - **Désactivée** : elle ne rend rien et ne lit rien (ni HTML, ni lecture de données) ;
// - **Activée** : elle précharge côté serveur (`prefetchQuery` + `HydrationBoundary`) les catégories de la galerie et
//   les types et les catégories de biens visibles des filtres : le HTML reçu contient déjà les cartes et les choix des
//   listes (référencement, aucun squelette, aucun saut de mise en page), et les hooks client les relisent dans le cache
//   sans nouvelle requête.
//   `prefetchQuery` n'échoue jamais : si une lecture rate ici, `GalleryContent` réessaie dans le navigateur.
//
// Les types et les catégories sont lus **directement par leur service** (`PropertyTypesServicesImpl.visible()`,
// `PropertyCategoriesServicesImpl.visible()`, publics) : une URL relative ne se résout pas côté serveur, et c'est la vraie
// lecture. Le navigateur, lui, appelle les routes `GET /api/v1/property-types/visible` et
// `GET /api/v1/property-categories/visible`. À la création de la feature `gallery`, `fetchGalleryApi` suivra le même
// chemin (`GalleryServicesImpl.collections()`) ; les hooks et les clés ne changent pas.
export async function GallerySection() {
  if (!(await isCatalogSectionEnabled("gallery"))) return null

  const queryClient = getQueryClient()
  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: GALLERY.collection,
      queryFn: () => fetchGalleryApi(),
    }),
    queryClient.prefetchQuery({
      queryKey: VISIBLE_PROPERTY_TYPES.collection,
      queryFn: () => PropertyTypesServicesImpl.visible(),
    }),
    queryClient.prefetchQuery({
      queryKey: VISIBLE_PROPERTY_CATEGORIES.collection,
      queryFn: () => PropertyCategoriesServicesImpl.visible(),
    }),
  ])

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <GalleryContent />
    </HydrationBoundary>
  )
}
