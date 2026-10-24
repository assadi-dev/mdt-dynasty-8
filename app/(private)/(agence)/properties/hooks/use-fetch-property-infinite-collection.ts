"use client"

import { useInfiniteQuery } from "@tanstack/react-query"

import type { ListPropertiesDto } from "@/features/properties/dto/schema"

import {
  fetchAvailablePropertyCollectionApi,
  fetchPropertyCollectionApi,
} from "../services/properties.api"
import { PROPERTIES } from "../services/properties.queries"
import type { PropertyScope } from "../types/property"

// La liste des biens par pages successives, pour le défilement infini de la vue cartes : mêmes recherche,
// filtres et tri que le tableau, la page suivante se demande à l'arrivée en bas. `query` ne porte pas `page`
// (c'est le paramètre de page de la requête) ; `pageSize` est la taille de chaque page.
// `scope` : comme `useFetchPropertyCollection`, la liste de la page « Biens disponibles » ou celle des Biens.
export function useFetchPropertyInfiniteCollection(
  query: Omit<ListPropertiesDto, "page">,
  scope: PropertyScope = "all"
) {
  const available = scope === "available"
  return useInfiniteQuery({
    queryKey: available
      ? PROPERTIES.availableInfinite(query)
      : PROPERTIES.collectionInfinite(query),
    queryFn: ({ pageParam, signal }) =>
      (available
        ? fetchAvailablePropertyCollectionApi
        : fetchPropertyCollectionApi)({ ...query, page: pageParam }, signal),
    initialPageParam: 1,
    // Une page au-delà de la dernière n'existe pas : plus rien à charger.
    getNextPageParam: ({ page, pageCount }) =>
      page < pageCount ? page + 1 : undefined,
  })
}
