"use client"

import { parseAsArrayOf, parseAsString, parseAsStringLiteral } from "nuqs"
import { useMemo } from "react"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import {
  ACCOUNT_SORT_FIELDS,
  ACCOUNT_STATUSES,
  type Account,
  type AccountStatus,
} from "@/features/accounts/dto/schema"

import { useFetchAccountCollection } from "./use-fetch-account-collection"

// Comme la page Employés : 15 par page, puis 30 et 60.
export const ACCOUNT_PAGE_SIZES = [15, 30, 60] as const

// Les filtres, au format de l'API : « Statut » (`?status=suspended`) et « Rôle », un ou plusieurs
// rôles (`?roleIds=a,b`).
const FILTERS = {
  status: parseAsStringLiteral(ACCOUNT_STATUSES),
  roleIds: parseAsArrayOf(parseAsString, ","),
}

// Les derniers créés d'abord, tant que l'utilisateur ne trie pas une autre colonne.
const OPTIONS = {
  sortFields: ACCOUNT_SORT_FIELDS,
  defaultSort: { orderBy: "createdAt", orderDirection: "desc" },
  pageSizes: ACCOUNT_PAGE_SIZES,
  defaultPageSize: 15,
  filters: FILTERS,
} satisfies UseDataTableOptions<
  (typeof ACCOUNT_SORT_FIELDS)[number],
  typeof FILTERS
>

// Références stables : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la
// requête charge, et TanStack Table recalculerait ses lignes.
const NO_ACCOUNTS: Account[] = []
const NO_ROLES: string[] = []

// Le tableau des comptes : son état d'URL (page, taille, recherche, tri, filtres) donne la requête
// de la page affichée (cf. `convention-requetes.md` §6), et la sélection donne les comptes cochés de
// cette page (les actions groupées).
export function useAccountsTable() {
  const table = useDataTable(OPTIONS)
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchAccountCollection(table.query)
  const accounts = data?.items ?? NO_ACCOUNTS

  // Les comptes cochés, parmi les lignes affichées (un id resté d'une ligne disparue est ignoré).
  const { selectedIds } = table
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return accounts.filter((account) => ids.has(account.id))
  }, [accounts, selectedIds])

  return {
    accounts,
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

    // Le statut du compte ; `null` : tous les comptes.
    status: table.filters.status,
    setStatus: (next: AccountStatus | null) =>
      table.setFilters({ status: next }),

    // Les rôles cochés ; aucun : tous les comptes.
    roleIds: table.filters.roleIds ?? NO_ROLES,
    setRoleIds: (next: string[]) =>
      table.setFilters({ roleIds: next.length > 0 ? next : null }),

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
