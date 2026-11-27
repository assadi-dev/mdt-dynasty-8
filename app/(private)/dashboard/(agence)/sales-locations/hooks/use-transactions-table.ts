"use client"

import { parseAsArrayOf, parseAsString, parseAsStringLiteral } from "nuqs"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import { useSelectedRows } from "@/components/shared/DataTable/hooks/use-selected-rows"
import {
  TRANSACTION_SORT_FIELDS,
  TRANSACTION_STATUSES,
  type Transaction,
  type TransactionStatus,
} from "@/features/transactions/dto/schema"

import type { TransactionFilters } from "../types/transaction"
import { useFetchTransactionCollection } from "./use-fetch-transaction-collection"

// 10 par page, puis 25 (le défaut de l'API) et 50.
export const TRANSACTION_PAGE_SIZES = [10, 25, 50] as const

// Les filtres, au format de l'API : `?categoryId=…&transactionTypeIds=a,b&zoneIds=a,b&statuses=ongoing,terminated`. Les
// types, les secteurs (`none` parmi eux pour les marges sans secteur) et les statuts sont à choix multiple.
const FILTERS = {
  categoryId: parseAsString,
  transactionTypeIds: parseAsArrayOf(parseAsString, ","),
  zoneIds: parseAsArrayOf(parseAsString, ","),
  statuses: parseAsArrayOf(parseAsStringLiteral(TRANSACTION_STATUSES), ","),
}

// Références stables : `?? []` créerait un tableau neuf à chaque rendu.
const NO_IDS: string[] = []
const NO_STATUSES: TransactionStatus[] = []

// Les plus récentes d'abord (la colonne « Date »), tant que l'utilisateur ne trie pas une autre colonne.
const OPTIONS = {
  sortFields: TRANSACTION_SORT_FIELDS,
  defaultSort: { orderBy: "createdAt", orderDirection: "desc" },
  pageSizes: TRANSACTION_PAGE_SIZES,
  defaultPageSize: 10,
  filters: FILTERS,
} satisfies UseDataTableOptions<
  (typeof TRANSACTION_SORT_FIELDS)[number],
  typeof FILTERS
>

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la requête charge,
// et TanStack Table recalculerait ses lignes.
const NO_TRANSACTIONS: Transaction[] = []

// Le tableau des locations et ventes : son état d'URL (page, taille, recherche, tri, filtres) donne la
// requête de la page affichée (cf. `convention-requetes.md` §6).
export function useTransactionsTable() {
  const table = useDataTable(OPTIONS)
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchTransactionCollection(table.query)

  const transactions = data?.items ?? NO_TRANSACTIONS

  // Les transactions cochées, toutes pages confondues.
  const { selected, offPageCount } = useSelectedRows(
    table.selectedIds,
    transactions
  )

  const filters: TransactionFilters = {
    categoryId: table.filters.categoryId,
    transactionTypeIds: table.filters.transactionTypeIds ?? NO_IDS,
    zoneIds: table.filters.zoneIds ?? NO_IDS,
    statuses: table.filters.statuses ?? NO_STATUSES,
  }

  return {
    transactions,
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
    offPageCount,
    clearSelection: table.clearSelection,
    deselect: table.deselect,

    // Les valeurs des filtres (`null`, ou une liste vide : pas de filtre) ; les changer ramène en page 1.
    filters,
    setFilters: (next: TransactionFilters) =>
      table.setFilters({
        categoryId: next.categoryId,
        transactionTypeIds:
          next.transactionTypeIds.length > 0 ? next.transactionTypeIds : null,
        zoneIds: next.zoneIds.length > 0 ? next.zoneIds : null,
        statuses: next.statuses.length > 0 ? next.statuses : null,
      }),

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
