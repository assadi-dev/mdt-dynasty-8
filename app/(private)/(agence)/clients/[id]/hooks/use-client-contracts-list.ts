"use client"

import {
  parseAsInteger,
  parseAsNumberLiteral,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs"
import { useEffect } from "react"

import { DEFAULT_ORDER_DIRECTION, ORDER_DIRECTIONS } from "@/core/params"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

import {
  CLIENT_VIEWS,
  CONTRACT_KINDS,
  CONTRACT_STATUS_FILTERS,
  DEFAULT_CLIENT_VIEW,
  type ClientContract,
  type ClientView,
  type ContractKind,
  type ContractStatusFilter,
  type ListClientContractsDto,
} from "../types/contract"
import { useFetchClientContracts } from "./use-fetch-client-contracts"

// « Éléments par page » : 5 par défaut, comme la maquette.
export const CONTRACT_PAGE_SIZES = [5, 10, 20] as const
const DEFAULT_PAGE_SIZE = 5
const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1

// La vue, le type de contrat, le statut, le tri, la page, sa taille et la recherche vivent dans
// l'URL (`?view=contracts&kind=sale&status=done&orderDirection=asc&page=2`) : un lien partagé ou
// « précédent » rouvrent la fiche telle quelle. Les valeurs par défaut n'y sont pas écrites ;
// `kind` ou `status` absent veut dire « tous ».
const PARSERS = {
  view: parseAsStringLiteral(CLIENT_VIEWS).withDefault(DEFAULT_CLIENT_VIEW),
  kind: parseAsStringLiteral(CONTRACT_KINDS),
  status: parseAsStringLiteral(CONTRACT_STATUS_FILTERS),
  orderDirection: parseAsStringLiteral(ORDER_DIRECTIONS).withDefault(
    DEFAULT_ORDER_DIRECTION
  ),
  page: parseAsInteger.withDefault(FIRST_PAGE),
  pageSize:
    parseAsNumberLiteral(CONTRACT_PAGE_SIZES).withDefault(DEFAULT_PAGE_SIZE),
  search: parseAsString.withDefault(""),
}

const NO_CONTRACTS: ClientContract[] = []

// Le panneau de la fiche d'un client : la vue ouverte et, pour les contrats, la page affichée
// (cf. `convention-requetes.md` §6). La vue Documents n'a pas de requête.
export function useClientContractsList(clientId: string) {
  const [params, setParams] = useQueryStates(PARSERS)
  const { view, kind, status, orderDirection, page, pageSize, search } = params

  const isContractsView = view === "contracts"
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS)

  const query: ListClientContractsDto = {
    kind: kind ?? undefined,
    status: status ?? undefined,
    orderDirection,
    page,
    pageSize,
    search: debouncedSearch,
  }
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchClientContracts(clientId, query, { enabled: isContractsView })

  // Une page au-delà de la dernière (un lien périmé) : retour à la dernière page qui existe.
  const lastPage = data ? Math.max(data.pageCount, FIRST_PAGE) : null
  useEffect(() => {
    if (lastPage !== null && page > lastPage) setParams({ page: lastPage })
  }, [lastPage, page, setParams])

  return {
    view,
    isContractsView,
    // Changer de vue repart d'une liste neuve : première page, ni filtre, ni recherche, tri par défaut.
    setView: (next: ClientView) =>
      setParams({
        view: next,
        kind: null,
        status: null,
        orderDirection: null,
        page: null,
        search: null,
      }),

    contracts: data?.items ?? NO_CONTRACTS,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    page,
    pageSize,
    isPending: isContractsView && isPending,
    isError,
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,

    setPage: (next: number) => setParams({ page: next }),
    setPageSize: (next: number) =>
      setParams({
        pageSize: CONTRACT_PAGE_SIZES.find((size) => size === next) ?? null,
        page: null,
      }),

    // Un filtre ou un tri ramène en première page.
    kind,
    setKind: (next: ContractKind | null) =>
      setParams({ kind: next, page: null }),
    status,
    setStatus: (next: ContractStatusFilter | null) =>
      setParams({ status: next, page: null }),
    orderDirection,
    setOrderDirection: (next: (typeof ORDER_DIRECTIONS)[number]) =>
      setParams({ orderDirection: next, page: null }),

    search,
    setSearch: (next: string) =>
      setParams({ search: next, page: null }, { history: "replace" }),
    // Une recherche ou un statut qui ne donne rien : « Aucun résultat » et un bouton pour tout effacer.
    isFiltered: search.trim() !== "" || status !== null,
    resetFilters: () =>
      setParams({ search: null, kind: null, status: null, page: null }),
  }
}
