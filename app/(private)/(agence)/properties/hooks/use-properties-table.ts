"use client"

import { parseAsBoolean, parseAsString, parseAsStringLiteral } from "nuqs"
import { useMemo } from "react"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import {
  PROPERTY_COMMERCIAL_MODES,
  PROPERTY_SORT_FIELDS,
  type Property,
} from "@/features/properties/dto/schema"

import type { PropertyFilters, PropertyScope } from "../types/property"
import { useFetchPropertyCollection } from "./use-fetch-property-collection"

// 10 par page : une ligne du tableau fait 68 px (maquette `ohrcM`, vignette de couverture). Puis 25 (le
// défaut de l'API) et 50.
export const PROPERTY_PAGE_SIZES = [10, 25, 50] as const

// Les filtres, au format de l'API : `?typeId=…&categoryId=…&commercialMode=rental&isAvailable=true&isOnline=false`.
const FILTERS = {
  typeId: parseAsString,
  categoryId: parseAsString,
  commercialMode: parseAsStringLiteral(PROPERTY_COMMERCIAL_MODES),
  isAvailable: parseAsBoolean,
  isOnline: parseAsBoolean,
}

// Les derniers ajoutés d'abord, tant que l'utilisateur ne trie pas une colonne. « Adresse » est masquée au
// premier affichage et se montre par « Colonnes ». Exporté : la vue cartes lit la même recherche et les mêmes
// filtres dans l'URL (`use-properties-cards.ts`).
export const PROPERTIES_LIST_OPTIONS = {
  sortFields: PROPERTY_SORT_FIELDS,
  defaultSort: { orderBy: "createdAt", orderDirection: "desc" },
  pageSizes: PROPERTY_PAGE_SIZES,
  defaultPageSize: 10,
  initialColumnVisibility: { address: false },
  filters: FILTERS,
} satisfies UseDataTableOptions<
  (typeof PROPERTY_SORT_FIELDS)[number],
  typeof FILTERS
>

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la requête
// charge, et TanStack Table recalculerait ses lignes.
const NO_PROPERTIES: Property[] = []

// Le tableau des biens : son état d'URL (page, taille, recherche, tri, filtres) donne la requête de la page
// affichée (cf. `convention-requetes.md` §6).
//
// `scope` : `"available"` lit la liste de la page « Biens disponibles » (tous les biens, disponibles ou non) ; le
// filtre « En ligne » n'y existe pas et ne part pas dans la requête, même présent dans l'URL.
export function usePropertiesTable(scope: PropertyScope = "all") {
  const table = useDataTable(PROPERTIES_LIST_OPTIONS)
  const query =
    scope === "available"
      ? { ...table.query, isOnline: undefined }
      : table.query
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchPropertyCollection(query, scope)

  const properties = data?.items ?? NO_PROPERTIES

  // Les biens cochés, parmi les lignes affichées (un id resté d'une ligne disparue est ignoré).
  const { selectedIds } = table
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return properties.filter((property) => ids.has(property.id))
  }, [properties, selectedIds])

  const filters: PropertyFilters = {
    typeId: table.filters.typeId,
    categoryId: table.filters.categoryId,
    commercialMode: table.filters.commercialMode,
    isAvailable: table.filters.isAvailable,
    isOnline: table.filters.isOnline,
  }

  return {
    properties,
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

    // Les valeurs des cinq filtres (`null` : pas de filtre) ; les changer ramène en page 1.
    filters,
    setFilters: (next: PropertyFilters) => table.setFilters(next),

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
