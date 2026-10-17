"use client"

import {
  parseAsInteger,
  parseAsNumberLiteral,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs"
import { useEffect } from "react"

import { useDebouncedValue } from "@/hooks/use-debounced-value"

import {
  CLIENT_TAB_PARAM,
  CLIENT_TABS,
  DEFAULT_CLIENT_TAB,
  TAB_CONTRACT_KIND,
  type ClientContract,
  type ClientTab,
  type ListClientContractsDto,
} from "../types/contract"
import { useFetchClientContracts } from "./use-fetch-client-contracts"

// « Éléments par page » : 5 par défaut, comme la maquette.
export const CONTRACT_PAGE_SIZES = [5, 10, 20] as const
const DEFAULT_PAGE_SIZE = 5
const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1

// L'onglet, la page, sa taille et la recherche vivent dans l'URL (`?onglet=ventes&page=2`) : un
// lien partagé ou « précédent » rouvrent la fiche telle quelle. Les valeurs par défaut n'y sont
// pas écrites.
const PARSERS = {
  [CLIENT_TAB_PARAM]:
    parseAsStringLiteral(CLIENT_TABS).withDefault(DEFAULT_CLIENT_TAB),
  page: parseAsInteger.withDefault(FIRST_PAGE),
  pageSize:
    parseAsNumberLiteral(CONTRACT_PAGE_SIZES).withDefault(DEFAULT_PAGE_SIZE),
  search: parseAsString.withDefault(""),
}

const NO_CONTRACTS: ClientContract[] = []

// Le panneau d'onglets de la fiche d'un client : l'onglet ouvert et, pour Locations et Ventes, la
// page de contrats affichée (cf. `convention-requetes.md` §6). Les onglets de fichiers n'ont pas
// de requête.
export function useClientContractsList(clientId: string) {
  const [params, setParams] = useQueryStates(PARSERS)
  const { onglet: tab, page, pageSize, search } = params

  const kind =
    tab === "locations" || tab === "ventes" ? TAB_CONTRACT_KIND[tab] : null
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS)

  const query: ListClientContractsDto = {
    kind: kind ?? "location",
    page,
    pageSize,
    search: debouncedSearch,
  }
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchClientContracts(clientId, query, { enabled: kind !== null })

  // Une page au-delà de la dernière (un lien périmé) : retour à la dernière page qui existe.
  const lastPage = data ? Math.max(data.pageCount, FIRST_PAGE) : null
  useEffect(() => {
    if (lastPage !== null && page > lastPage) setParams({ page: lastPage })
  }, [lastPage, page, setParams])

  return {
    tab,
    // Changer d'onglet repart d'une liste neuve : première page, recherche vide.
    setTab: (next: ClientTab) =>
      setParams({ onglet: next, page: null, search: null }),
    kind,
    contracts: data?.items ?? NO_CONTRACTS,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    page,
    pageSize,
    isPending: kind !== null && isPending,
    isError,
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,

    setPage: (next: number) => setParams({ page: next }),
    setPageSize: (next: number) =>
      setParams({
        pageSize: CONTRACT_PAGE_SIZES.find((size) => size === next) ?? null,
        page: null,
      }),

    search,
    setSearch: (next: string) =>
      setParams({ search: next, page: null }, { history: "replace" }),
    isSearching: search.trim() !== "",
    resetSearch: () => setParams({ search: null, page: null }),
  }
}
