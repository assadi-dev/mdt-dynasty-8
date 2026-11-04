import { dehydrate, HydrationBoundary } from "@tanstack/react-query"
import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { getQueryClient } from "@/lib/query-client"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { CatalogPageClient } from "./components/catalog-page-client"
import { fetchFeaturedPropertiesApi } from "./services/featured-properties.api"
import { FEATURED_PROPERTIES } from "./services/featured-properties.queries"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.catalog.label,
    description: APP_PAGES.catalog.description,
  })
}

// Page publique : les données des sections sont **préchargées côté serveur** (`prefetchQuery` + `HydrationBoundary`).
// Le HTML contient déjà les biens d'exception (lisibles par un moteur de recherche, aucun squelette ni saut de
// mise en page), et le hook client les relit dans le cache sans nouvelle requête (`staleTime` du client de requêtes).
// `prefetchQuery` n'échoue jamais : si la lecture rate ici, la section réessaie dans le navigateur.
//
// À la création de la feature `featured-properties`, `queryFn` appelle directement
// `FeaturedPropertiesServicesImpl.collections()` (aucun aller-retour HTTP vers sa propre route) ; le hook et la clé
// ne changent pas. Navbar et pied de page sont dans le layout du groupe (`(catalog)/layout.tsx`).
export default async function Page() {
  const queryClient = getQueryClient()
  await queryClient.prefetchQuery({
    queryKey: FEATURED_PROPERTIES.collection,
    queryFn: () => fetchFeaturedPropertiesApi(),
  })

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CatalogPageClient />
    </HydrationBoundary>
  )
}
