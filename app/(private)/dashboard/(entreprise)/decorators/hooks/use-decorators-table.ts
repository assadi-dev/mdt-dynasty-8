"use client"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import { useSelectedRows } from "@/components/shared/DataTable/hooks/use-selected-rows"
import {
  DECORATOR_SORT_FIELDS,
  type Decorator,
} from "@/features/decorators/dto/schema"

import { useFetchDecoratorCollection } from "./use-fetch-decorator-collection"

// « 15 par page » (maquette), puis 30 et 60.
export const DECORATOR_PAGE_SIZES = [15, 30, 60] as const

// Les derniers ajoutés d'abord, tant que l'utilisateur ne trie pas une autre colonne. « Temps de création »
// et « Modifié le » sont masquées au premier affichage et se montrent par « Colonnes ».
const OPTIONS = {
  sortFields: DECORATOR_SORT_FIELDS,
  defaultSort: { orderBy: "createdAt", orderDirection: "desc" },
  pageSizes: DECORATOR_PAGE_SIZES,
  defaultPageSize: 15,
  initialColumnVisibility: { averageCreationTime: false, updatedAt: false },
} satisfies UseDataTableOptions<(typeof DECORATOR_SORT_FIELDS)[number]>

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la requête charge,
// et TanStack Table recalculerait ses lignes.
const NO_DECORATORS: Decorator[] = []

// Le tableau des décorateurs : son état d'URL (page, taille, recherche, tri) donne la requête de la page
// affichée (cf. `convention-requetes.md` §6).
export function useDecoratorsTable() {
  const table = useDataTable(OPTIONS)
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchDecoratorCollection(table.query)
  const decorators = data?.items ?? NO_DECORATORS

  // Les décorateurs cochés, toutes pages confondues.
  const { selected, offPageCount } = useSelectedRows(
    table.selectedIds,
    decorators
  )

  return {
    decorators,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    isPending,
    isError,
    // Une autre page, un autre tri ou une autre recherche charge : les lignes affichées sont celles d'avant.
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,
    controls: table.controls,
    selected,
    offPageCount,
    clearSelection: table.clearSelection,
    deselect: table.deselect,
    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
