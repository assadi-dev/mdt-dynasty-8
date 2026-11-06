"use client"

import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query"

import { nextCatalogPage } from "@/app/(public)/catalog/lib/infinite-pages"
import type { ListCatalogDecoratorsDto } from "@/features/decorators/dto/schema"

import { fetchCatalogDecoratorCollectionApi } from "../services/catalog-decorators.api"
import { CATALOG_DECORATORS } from "../services/catalog-decorators.queries"

// Les décorateurs par pages successives, pour le défilement infini : la page suivante se demande à l'arrivée en bas.
// `query` ne porte pas `page` (c'est le paramètre de page de la requête) ; chaque recherche et chaque tri ont leur liste,
// sous leur propre clé. `page.tsx` a préchargé la première page côté serveur (`HydrationBoundary`) : elle est déjà dans le
// cache au premier rendu, sans squelette ni requête.
//
// Pendant le chargement d'une autre recherche ou d'un autre tri, les cartes affichées restent (`keepPreviousData`),
// atténuées par la grille.
export function useFetchCatalogDecoratorInfiniteCollection(
  query: Omit<ListCatalogDecoratorsDto, "page">
) {
  return useInfiniteQuery({
    queryKey: CATALOG_DECORATORS.collectionInfinite(query),
    queryFn: ({ pageParam, signal }) =>
      fetchCatalogDecoratorCollectionApi({ ...query, page: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: nextCatalogPage,
    placeholderData: keepPreviousData,
  })
}
