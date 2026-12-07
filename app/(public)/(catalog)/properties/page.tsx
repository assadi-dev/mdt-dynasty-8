import { dehydrate, HydrationBoundary } from "@tanstack/react-query"
import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { getQueryClient } from "@/lib/query-client"
import { generateTitleMetadata, type PageProps } from "@/lib/page-metadata"

import { VISIBLE_PROPERTY_CATEGORIES } from "../services/property-categories.queries"
import { VISIBLE_PROPERTY_TYPES } from "../services/property-types.queries"
import { PropertiesPageClient } from "./components/properties-page-client"
import { CATALOG_PROPERTIES } from "./services/catalog-properties.queries"
import { loadCatalogProperties } from "./services/catalog-properties.server"
import {
  loadCatalogSearchParams,
  toCatalogQuery,
} from "./services/catalog-properties.utils"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.catalogProperties.seo.title,
    description: APP_PAGES.catalogProperties.seo.description,
    canonical: APP_PAGES.catalogProperties.path,
  })
}

// Le catalogue complet des biens (`/properties`, maquette `cD4Ck`, cf. maquette/decisions/catalogue-biens.md) : tous les
// biens en ligne avec une photo, en défilement infini, avec un panneau de filtres.
//
// **Préchargement côté serveur** (`prefetchInfiniteQuery` + `HydrationBoundary`) : la page lit les filtres de l'URL
// avec les mêmes parseurs que le navigateur (`loadCatalogSearchParams` — ceux que la Galerie de l'accueil y pose), en
// tire la même requête, donc la même clé de cache, et précharge la **première page** du catalogue ainsi que les types et
// les catégories visibles des listes de filtres. Le HTML reçu contient déjà les cartes (référencement, aucun squelette,
// aucun saut de mise en page) ; les hooks client les relisent dans le cache sans nouvelle requête, puis le navigateur
// charge les pages suivantes par la route. Un préchargement n'échoue jamais : si une lecture rate ici, le navigateur
// réessaie.
//
// Les lectures passent **directement par les services publics** (une URL relative ne se résout pas côté serveur).
export default async function Page({ searchParams }: PageProps) {
  const query = toCatalogQuery(await loadCatalogSearchParams(searchParams))

  const queryClient = getQueryClient()
  await Promise.all([
    queryClient.prefetchInfiniteQuery({
      queryKey: CATALOG_PROPERTIES.collectionInfinite(query),
      queryFn: ({ pageParam }) =>
        loadCatalogProperties({ ...query, page: pageParam }),
      initialPageParam: 1,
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
      <PropertiesPageClient />
    </HydrationBoundary>
  )
}
