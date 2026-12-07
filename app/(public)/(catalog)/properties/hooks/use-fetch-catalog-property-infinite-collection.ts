"use client"

import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query"

import { nextCatalogPage } from "@/app/(public)/catalog/lib/infinite-pages"
import type { ListCatalogPropertiesDto } from "@/features/properties/dto/schema"

import { fetchCatalogPropertyCollectionApi } from "../services/catalog-properties.api"
import { CATALOG_PROPERTIES } from "../services/catalog-properties.queries"

// Le catalogue public par pages successives, pour le défilement infini : la page suivante se demande à l'arrivée en bas.
// `query` ne porte pas `page` (c'est le paramètre de page de la requête) ; `pageSize` est la taille de chaque page.
// `page.tsx` a préchargé la première page côté serveur (`HydrationBoundary`) : elle est déjà dans le cache au premier
// rendu, sans squelette ni requête.
//
// Pendant le chargement d'autres filtres, les cartes affichées restent (`keepPreviousData`), atténuées par la grille.
export function useFetchCatalogPropertyInfiniteCollection(
  query: Omit<ListCatalogPropertiesDto, "page">,
  startPage = 1
) {
  return useInfiniteQuery({
    queryKey: CATALOG_PROPERTIES.collectionInfinite(query, startPage),
    queryFn: ({ pageParam, signal }) =>
      fetchCatalogPropertyCollectionApi({ ...query, page: pageParam }, signal),
    initialPageParam: startPage,
    getNextPageParam: nextCatalogPage,
    placeholderData: keepPreviousData,
  })
}
