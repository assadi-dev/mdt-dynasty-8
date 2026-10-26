"use client"

import { parseAsString, parseAsStringLiteral } from "nuqs"
import { useMemo } from "react"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import {
  SALE_LOCATION_SORT_FIELDS,
  SALE_LOCATION_STATUSES,
  type SaleLocation,
} from "@/features/sale-locations/dto/schema"

import type { SaleLocationFilters } from "../types/sale-location"
import { useFetchSaleLocationCollection } from "./use-fetch-sale-location-collection"

// 10 par page, puis 25 (le défaut de l'API) et 50.
export const SALE_LOCATION_PAGE_SIZES = [10, 25, 50] as const

// Les filtres, au format de l'API : `?categoryId=…&transactionTypeId=…&status=ongoing`.
const FILTERS = {
  categoryId: parseAsString,
  transactionTypeId: parseAsString,
  status: parseAsStringLiteral(SALE_LOCATION_STATUSES),
}

// Les plus récentes d'abord (la colonne « Date »), tant que l'utilisateur ne trie pas une autre colonne.
const OPTIONS = {
  sortFields: SALE_LOCATION_SORT_FIELDS,
  defaultSort: { orderBy: "createdAt", orderDirection: "desc" },
  pageSizes: SALE_LOCATION_PAGE_SIZES,
  defaultPageSize: 10,
  filters: FILTERS,
} satisfies UseDataTableOptions<
  (typeof SALE_LOCATION_SORT_FIELDS)[number],
  typeof FILTERS
>

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la requête charge,
// et TanStack Table recalculerait ses lignes.
const NO_SALE_LOCATIONS: SaleLocation[] = []

// Le tableau des locations et ventes : son état d'URL (page, taille, recherche, tri, filtres) donne la
// requête de la page affichée (cf. `convention-requetes.md` §6).
export function useSaleLocationsTable() {
  const table = useDataTable(OPTIONS)
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchSaleLocationCollection(table.query)

  const saleLocations = data?.items ?? NO_SALE_LOCATIONS

  // Les transactions cochées, parmi les lignes affichées (un id resté d'une ligne disparue est ignoré).
  const { selectedIds } = table
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return saleLocations.filter((saleLocation) => ids.has(saleLocation.id))
  }, [saleLocations, selectedIds])

  const filters: SaleLocationFilters = {
    categoryId: table.filters.categoryId,
    transactionTypeId: table.filters.transactionTypeId,
    status: table.filters.status,
  }

  return {
    saleLocations,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    isPending,
    isError,
    // Une autre page, un autre tri, une autre recherche ou un autre filtre charge : les lignes affichées
    // sont celles d'avant.
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,
    controls: table.controls,
    selected,
    clearSelection: table.clearSelection,

    // Les valeurs des trois filtres (`null` : pas de filtre) ; les changer ramène en page 1.
    filters,
    setFilters: (next: SaleLocationFilters) => table.setFilters(next),

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
