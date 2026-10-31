"use client"

import { parseAsStringLiteral } from "nuqs"
import { useMemo } from "react"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import {
  TRANSACTION_OPERATORS,
  TRANSACTION_TYPE_SORT_FIELDS,
  type TransactionOperator,
  type TransactionType,
} from "@/features/transaction-types/dto/schema"

import { useFetchMarginCollection } from "./use-fetch-margin-collection"

// « 15 par page » comme les autres tableaux, puis 30 et 60.
export const MARGIN_PAGE_SIZES = [15, 30, 60] as const

// Le filtre « Sens » (`?operator=decrease`), au format de l'API.
const FILTERS = {
  operator: parseAsStringLiteral(TRANSACTION_OPERATORS),
}

// Les dernières ajoutées d'abord, tant que l'utilisateur ne trie pas une autre colonne. Les dates sont
// masquées au premier affichage (la maquette n'a que Marge, Sens, Pourcentage et Exemple) et se
// montrent par « Colonnes ».
const OPTIONS = {
  sortFields: TRANSACTION_TYPE_SORT_FIELDS,
  defaultSort: { orderBy: "createdAt", orderDirection: "desc" },
  pageSizes: MARGIN_PAGE_SIZES,
  defaultPageSize: 15,
  initialColumnVisibility: { createdAt: false, updatedAt: false },
  filters: FILTERS,
} satisfies UseDataTableOptions<
  (typeof TRANSACTION_TYPE_SORT_FIELDS)[number],
  typeof FILTERS
>

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la requête
// charge, et TanStack Table recalculerait ses lignes.
const NO_MARGINS: TransactionType[] = []

// Le tableau des marges : son état d'URL (page, taille, recherche, tri, sens) donne la requête de la
// page affichée (cf. `convention-requetes.md` §6).
export function useMarginsTable() {
  const table = useDataTable(OPTIONS)
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchMarginCollection(table.query)
  const margins = data?.items ?? NO_MARGINS

  // Les marges cochées, parmi les lignes affichées (un id resté d'une ligne disparue est ignoré).
  const { selectedIds } = table
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return margins.filter((margin) => ids.has(margin.id))
  }, [margins, selectedIds])

  return {
    margins,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    isPending,
    isError,
    // Une autre page, un autre tri, une autre recherche ou un autre filtre charge : les lignes
    // affichées sont celles d'avant.
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,
    controls: table.controls,
    selected,
    clearSelection: table.clearSelection,

    // Le sens filtré ; `null` : toutes les marges.
    operator: table.filters.operator,
    setOperator: (next: TransactionOperator | null) =>
      table.setFilters({ operator: next }),

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
