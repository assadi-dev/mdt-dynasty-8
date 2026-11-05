"use client"

import { parseAsBoolean } from "nuqs"
import { useMemo } from "react"

import { useFetchPropertyTypeCollection } from "@/app/(private)/dashboard/(entreprise)/properties/hooks/use-fetch-property-type-collection"
import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import {
  PROPERTY_TYPE_SORT_FIELDS,
  type PropertyType,
} from "@/features/property-types/dto/schema"

// « 15 par page » comme les autres tableaux, puis 30 et 60.
export const PROPERTY_TYPE_PAGE_SIZES = [15, 30, 60] as const

// Le filtre « Visibilité » (`?isVisible=false`), au format de l'API.
const FILTERS = {
  isVisible: parseAsBoolean,
}

// Les types de A à Z, tant que l'utilisateur ne trie pas une autre colonne. Leur ordre d'affichage dans le
// catalogue n'est pas porté par cette liste : il est géré ailleurs.
const OPTIONS = {
  sortFields: PROPERTY_TYPE_SORT_FIELDS,
  defaultSort: { orderBy: "name", orderDirection: "asc" },
  pageSizes: PROPERTY_TYPE_PAGE_SIZES,
  defaultPageSize: 15,
  filters: FILTERS,
} satisfies UseDataTableOptions<
  (typeof PROPERTY_TYPE_SORT_FIELDS)[number],
  typeof FILTERS
>

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la requête
// charge, et TanStack Table recalculerait ses lignes.
const NO_TYPES: PropertyType[] = []

// Le tableau des types de biens : son état d'URL (page, taille, recherche, tri, visibilité) donne la
// requête de la page affichée (cf. `convention-requetes.md` §6).
export function usePropertyTypesTable() {
  const table = useDataTable(OPTIONS)
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchPropertyTypeCollection(table.query)
  const types = data?.items ?? NO_TYPES

  // Les types cochés, parmi les lignes affichées (un id resté d'une ligne disparue est ignoré).
  const { selectedIds } = table
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return types.filter((type) => ids.has(type.id))
  }, [types, selectedIds])

  return {
    types,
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

    // La visibilité filtrée ; `null` : tous les types.
    isVisible: table.filters.isVisible,
    setIsVisible: (next: boolean | null) =>
      table.setFilters({ isVisible: next }),

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
