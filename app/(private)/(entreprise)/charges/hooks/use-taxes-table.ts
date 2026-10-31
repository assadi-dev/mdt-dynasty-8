"use client"

import { useMemo } from "react"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import { TAX_SORT_FIELDS, type Tax } from "@/features/taxes/dto/schema"

import { useFetchTaxCollection } from "./use-fetch-tax-collection"

// « 15 par page » comme les autres tableaux, puis 30 et 60.
export const TAX_PAGE_SIZES = [15, 30, 60] as const

// Les dernières ajoutées d'abord, tant que l'utilisateur ne trie pas une autre colonne. « Modifiée le »
// est affichée (maquette) ; « Ajoutée le » est masquée au premier affichage et se montre par
// « Colonnes ».
const OPTIONS = {
  sortFields: TAX_SORT_FIELDS,
  defaultSort: { orderBy: "createdAt", orderDirection: "desc" },
  pageSizes: TAX_PAGE_SIZES,
  defaultPageSize: 15,
  initialColumnVisibility: { createdAt: false },
} satisfies UseDataTableOptions<(typeof TAX_SORT_FIELDS)[number]>

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la requête
// charge, et TanStack Table recalculerait ses lignes.
const NO_TAXES: Tax[] = []

// Le tableau des taxes : son état d'URL (page, taille, recherche, tri) donne la requête de la page
// affichée (cf. `convention-requetes.md` §6).
export function useTaxesTable() {
  const table = useDataTable(OPTIONS)
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchTaxCollection(table.query)
  const taxes = data?.items ?? NO_TAXES

  // Les taxes cochées, parmi les lignes affichées (un id resté d'une ligne disparue est ignoré).
  const { selectedIds } = table
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return taxes.filter((tax) => ids.has(tax.id))
  }, [taxes, selectedIds])

  return {
    taxes,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    isPending,
    isError,
    // Une autre page, un autre tri ou une autre recherche charge : les lignes affichées sont celles
    // d'avant.
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,
    controls: table.controls,
    selected,
    clearSelection: table.clearSelection,

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
