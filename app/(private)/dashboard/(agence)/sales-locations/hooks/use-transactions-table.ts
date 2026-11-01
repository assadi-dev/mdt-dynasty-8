"use client"

import { parseAsString, parseAsStringLiteral } from "nuqs"
import { useMemo } from "react"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import {
  TRANSACTION_SORT_FIELDS,
  TRANSACTION_STATUSES,
  type Transaction,
} from "@/features/transactions/dto/schema"

import type { TransactionFilters } from "../types/transaction"
import { useFetchTransactionCollection } from "./use-fetch-transaction-collection"

// 10 par page, puis 25 (le défaut de l'API) et 50.
export const TRANSACTION_PAGE_SIZES = [10, 25, 50] as const

// Les filtres, au format de l'API : `?categoryId=…&transactionTypeId=…&status=ongoing`.
const FILTERS = {
  categoryId: parseAsString,
  transactionTypeId: parseAsString,
  status: parseAsStringLiteral(TRANSACTION_STATUSES),
}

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

  // Les transactions cochées, parmi les lignes affichées (un id resté d'une ligne disparue est ignoré).
  const { selectedIds } = table
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return transactions.filter((transaction) => ids.has(transaction.id))
  }, [transactions, selectedIds])

  const filters: TransactionFilters = {
    categoryId: table.filters.categoryId,
    transactionTypeId: table.filters.transactionTypeId,
    status: table.filters.status,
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
    clearSelection: table.clearSelection,

    // Les valeurs des trois filtres (`null` : pas de filtre) ; les changer ramène en page 1.
    filters,
    setFilters: (next: TransactionFilters) => table.setFilters(next),

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
