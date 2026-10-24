"use client"

import { useMemo } from "react"

import { useDataTable } from "@/components/shared/DataTable/hooks/use-data-table"
import type { Property } from "@/features/properties/dto/schema"

import type { PropertyFilters, PropertyScope } from "../types/property"
import { useFetchPropertyInfiniteCollection } from "./use-fetch-property-infinite-collection"
import { PROPERTIES_LIST_OPTIONS } from "./use-properties-table"

// 12 cartes par page : trois rangées de quatre (« 12 sur 41 biens chargés », maquette `dx49z`).
export const PROPERTY_CARDS_PAGE_SIZE = 12

// Référence stable : `?? []` créerait un tableau neuf à chaque rendu tant que la requête charge.
const NO_PROPERTIES: Property[] = []

// La vue cartes : la même recherche et les mêmes filtres que le tableau (ils vivent dans l'URL, sous les mêmes
// noms : changer de vue les garde), lus par pages successives pour le défilement infini. Pas de tri choisi
// (aucun menu « Trier par » n'est dessiné) : les derniers ajoutés d'abord. La page, la taille de page et le tri du
// tableau restent dans l'URL sans effet ici.
//
// `scope` : comme `usePropertiesTable`, la liste des Biens ou celle de la page « Biens disponibles ».
export function usePropertiesCards(scope: PropertyScope = "all") {
  const table = useDataTable(PROPERTIES_LIST_OPTIONS)
  // La recherche (temporisée) et les cinq filtres de la requête du tableau ; sa page, sa taille de page et son tri
  // ne servent pas ici.
  const { search, typeId, categoryId, commercialMode } = table.query
  const available = scope === "available"
  const { isAvailable } = table.query
  const isOnline = available ? undefined : table.query.isOnline
  const query = useMemo(
    () => ({
      search,
      typeId,
      categoryId,
      commercialMode,
      isAvailable,
      isOnline,
      orderBy: "createdAt" as const,
      orderDirection: "desc" as const,
      pageSize: PROPERTY_CARDS_PAGE_SIZE,
    }),
    [search, typeId, categoryId, commercialMode, isAvailable, isOnline]
  )

  const {
    data,
    isPending,
    isError,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useFetchPropertyInfiniteCollection(query, scope)

  const properties = useMemo(
    () => data?.pages.flatMap((result) => result.items) ?? NO_PROPERTIES,
    [data]
  )

  const propertyFilters: PropertyFilters = {
    typeId: table.filters.typeId,
    categoryId: table.filters.categoryId,
    commercialMode: table.filters.commercialMode,
    isAvailable: table.filters.isAvailable,
    isOnline: table.filters.isOnline,
  }

  return {
    properties,
    // Le total des biens qui correspondent à la recherche et aux filtres (celui de la dernière page reçue).
    total: data?.pages.at(-1)?.total ?? 0,
    isPending,
    isError,
    // Une autre recherche, un autre filtre, ou un rechargement (après une modification) : les cartes affichées
    // sont celles d'avant.
    isRefetching: isFetching && !isPending && !isFetchingNextPage,
    isFetchingNextPage,
    hasNextPage,
    // `cancelRefetch: false` : une page déjà demandée n'est ni annulée ni redemandée (le repère peut se déclencher
    // plusieurs fois avant que la page n'arrive).
    fetchNextPage: () => void fetchNextPage({ cancelRefetch: false }),
    refetch,

    search: table.controls.search,
    setSearch: table.controls.onSearchChange,
    filters: propertyFilters,
    setFilters: (next: PropertyFilters) => table.setFilters(next),
    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
