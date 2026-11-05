"use client"

import { useMemo } from "react"

import { useFetchPropertyCategoryCollection } from "@/app/(private)/dashboard/(entreprise)/properties/hooks/use-fetch-property-category-collection"
import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import {
  PROPERTY_CATEGORY_SORT_FIELDS,
  type PropertyCategory,
} from "@/features/property-categories/dto/schema"

// « 15 par page » comme les autres tableaux, puis 30 et 60.
export const PROPERTY_CATEGORY_PAGE_SIZES = [15, 30, 60] as const

// Les catégories de A à Z, comme dans les listes de choix des formulaires, tant que l'utilisateur ne trie
// pas une autre colonne.
const OPTIONS = {
  sortFields: PROPERTY_CATEGORY_SORT_FIELDS,
  defaultSort: { orderBy: "name", orderDirection: "asc" },
  pageSizes: PROPERTY_CATEGORY_PAGE_SIZES,
  defaultPageSize: 15,
} satisfies UseDataTableOptions<(typeof PROPERTY_CATEGORY_SORT_FIELDS)[number]>

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la requête
// charge, et TanStack Table recalculerait ses lignes.
const NO_CATEGORIES: PropertyCategory[] = []

// Le tableau des catégories de biens : son état d'URL (page, taille, recherche, tri) donne la requête de la
// page affichée (cf. `convention-requetes.md` §6). Pas de filtre : la recherche est le seul réglage.
export function usePropertyCategoriesTable() {
  const table = useDataTable(OPTIONS)
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchPropertyCategoryCollection(table.query)
  const categories = data?.items ?? NO_CATEGORIES

  // Les catégories cochées, parmi les lignes affichées (un id resté d'une ligne disparue est ignoré).
  const { selectedIds } = table
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return categories.filter((category) => ids.has(category.id))
  }, [categories, selectedIds])

  return {
    categories,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    isPending,
    isError,
    // Une autre page, un autre tri ou une autre recherche charge : les lignes affichées sont celles d'avant.
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,
    controls: table.controls,
    selected,
    clearSelection: table.clearSelection,

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
