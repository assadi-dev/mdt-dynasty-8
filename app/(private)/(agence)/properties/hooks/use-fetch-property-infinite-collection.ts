"use client"

import { useInfiniteQuery } from "@tanstack/react-query"

import type { ListPropertiesDto } from "@/features/properties/dto/schema"

import { fetchPropertyCollectionApi } from "../services/properties.api"
import { PROPERTIES } from "../services/properties.queries"

// La liste des biens par pages successives, pour le défilement infini de la vue cartes : mêmes recherche,
// filtres et tri que le tableau, la page suivante se demande à l'arrivée en bas. `query` ne porte pas `page`
// (c'est le paramètre de page de la requête) ; `pageSize` est la taille de chaque page.
export function useFetchPropertyInfiniteCollection(
  query: Omit<ListPropertiesDto, "page">
) {
  return useInfiniteQuery({
    queryKey: PROPERTIES.collectionInfinite(query),
    queryFn: ({ pageParam, signal }) =>
      fetchPropertyCollectionApi({ ...query, page: pageParam }, signal),
    initialPageParam: 1,
    // Une page au-delà de la dernière n'existe pas : plus rien à charger.
    getNextPageParam: ({ page, pageCount }) =>
      page < pageCount ? page + 1 : undefined,
  })
}
