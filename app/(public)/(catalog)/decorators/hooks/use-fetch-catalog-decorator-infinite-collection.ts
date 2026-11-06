"use client"

import { useInfiniteQuery } from "@tanstack/react-query"

import { nextCatalogPage } from "@/app/(public)/catalog/lib/infinite-pages"

import { fetchCatalogDecoratorCollectionApi } from "../services/catalog-decorators.api"
import { CATALOG_DECORATORS } from "../services/catalog-decorators.queries"
import { CATALOG_DECORATORS_QUERY } from "../services/catalog-decorators.utils"

// Les décorateurs par pages successives, pour le défilement infini : la page suivante se demande à l'arrivée en bas.
// `page.tsx` a préchargé la première page côté serveur (`HydrationBoundary`) : elle est déjà dans le cache au premier rendu,
// sans squelette ni requête.
export function useFetchCatalogDecoratorInfiniteCollection() {
  return useInfiniteQuery({
    queryKey: CATALOG_DECORATORS.collectionInfinite(CATALOG_DECORATORS_QUERY),
    queryFn: ({ pageParam, signal }) =>
      fetchCatalogDecoratorCollectionApi(
        { ...CATALOG_DECORATORS_QUERY, page: pageParam },
        signal
      ),
    initialPageParam: 1,
    getNextPageParam: nextCatalogPage,
  })
}
