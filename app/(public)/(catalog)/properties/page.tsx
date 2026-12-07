import {
  dehydrate,
  HydrationBoundary,
  type InfiniteData,
} from "@tanstack/react-query"
import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"
import type { CatalogPropertyCollection } from "@/features/properties/dto/schema"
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
  isDefaultCatalogView,
  loadCatalogSearchParams,
  toCatalogPagePath,
  toCatalogQuery,
  toCatalogStartPage,
} from "./services/catalog-properties.utils"

// Les pages 2, 3… du catalogue entier ont chacune leur titre et leur adresse de référence ; les vues filtrées ou triées
// renvoient au catalogue.
export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const params = await loadCatalogSearchParams(searchParams)
  const page = toCatalogStartPage(params)
  const isNumbered = page > 1 && isDefaultCatalogView(params)
  const { title, description } = APP_PAGES.catalogProperties.seo
  return generateTitleMetadata({
    title: isNumbered ? CATALOG.properties.pages.title(title, page) : title,
    description,
    canonical: isNumbered
      ? toCatalogPagePath(page)
      : APP_PAGES.catalogProperties.path,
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
// réessaie. `?page=3` précharge la troisième page, d'où part alors le défilement (les liens sous la liste).
//
// Les lectures passent **directement par les services publics** (une URL relative ne se résout pas côté serveur).
export default async function Page({ searchParams }: PageProps) {
  const params = await loadCatalogSearchParams(searchParams)
  const query = toCatalogQuery(params)
  const startPage = toCatalogStartPage(params)
  const queryKey = CATALOG_PROPERTIES.collectionInfinite(query, startPage)

  const queryClient = getQueryClient()
  await Promise.all([
    queryClient.prefetchInfiniteQuery({
      queryKey,
      queryFn: ({ pageParam }) =>
        loadCatalogProperties({ ...query, page: pageParam }),
      initialPageParam: startPage,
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

  // Une page au-delà de la dernière (lien périmé, biens retirés) ramène à la dernière qui existe.
  const pageCount =
    queryClient.getQueryData<InfiniteData<CatalogPropertyCollection>>(queryKey)
      ?.pages[0]?.pageCount
  if (pageCount !== undefined && startPage > Math.max(1, pageCount)) {
    redirect(toCatalogPagePath(Math.max(1, pageCount), params))
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PropertiesPageClient />
    </HydrationBoundary>
  )
}
