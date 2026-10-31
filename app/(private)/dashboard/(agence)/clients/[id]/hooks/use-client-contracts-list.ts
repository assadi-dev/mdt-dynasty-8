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
import type { PropertyType } from "@/features/property-types/dto/schema"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

import { useFetchPropertyTypeCollection } from "../../../../(entreprise)/manage-properties/hooks/use-fetch-property-type-collection"
import { splitContractKind } from "../services/client-contracts.utils"
import {
  CLIENT_VIEWS,
  CONTRACT_STATUS_FILTERS,
  DEFAULT_CLIENT_VIEW,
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

// Les types de bien du menu « Type de contrat », dans l'ordre d'affichage de l'agence (leur `position`) :
// une seule page suffit, il y en a une dizaine.
const PROPERTY_TYPES_QUERY = {
  orderBy: "position",
  orderDirection: "asc",
  pageSize: 100,
} as const

// La vue, le type de contrat, le statut, le tri, la page, sa taille et la recherche vivent dans
// l'URL (`?view=contracts&kind=sale&status=ongoing&orderDirection=asc&page=2`) : un lien partagé ou
// « précédent » rouvrent la fiche telle quelle. Les valeurs par défaut n'y sont pas écrites ;
// `kind` ou `status` absent veut dire « tous ». `kind` est `rental`, `sale` ou l'identifiant d'un type de
// bien (`splitContractKind`).
const PARSERS = {
  view: parseAsStringLiteral(CLIENT_VIEWS).withDefault(DEFAULT_CLIENT_VIEW),
  kind: parseAsString,
  status: parseAsStringLiteral(CONTRACT_STATUS_FILTERS),
  orderDirection: parseAsStringLiteral(ORDER_DIRECTIONS).withDefault(
    DEFAULT_ORDER_DIRECTION
  ),
  page: parseAsInteger.withDefault(FIRST_PAGE),
  pageSize:
    parseAsNumberLiteral(CONTRACT_PAGE_SIZES).withDefault(DEFAULT_PAGE_SIZE),
  search: parseAsString.withDefault(""),
}

const NO_CONTRACTS: SaleLocation[] = []
const NO_PROPERTY_TYPES: PropertyType[] = []

// Le panneau de la fiche d'un client : la vue ouverte et, pour les contrats, la page affichée
// (cf. `convention-requetes.md` §6). La vue Documents n'a pas de requête. `canReadContracts`
// (`sale-location:read`) et `canReadPropertyTypes` (`property-type:read`) coupent les requêtes que l'API
// refuserait : sans le second, le menu ne propose que les locations et les ventes.
export function useClientContractsList(
  clientId: string,
  {
    canReadContracts = true,
    canReadPropertyTypes = true,
  }: { canReadContracts?: boolean; canReadPropertyTypes?: boolean } = {}
) {
  const [params, setParams] = useQueryStates(PARSERS)
  const { view, kind, status, orderDirection, page, pageSize, search } = params

  const isContractsView = view === "contracts"
  const isEnabled = isContractsView && canReadContracts
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS)

  const query: ListClientContractsDto = {
    ...splitContractKind(kind),
    status: status ?? undefined,
    orderDirection,
    page,
    pageSize,
    search: debouncedSearch,
  }
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchClientContracts(clientId, query, { enabled: isEnabled })
  const propertyTypes = useFetchPropertyTypeCollection(PROPERTY_TYPES_QUERY, {
    enabled: isEnabled && canReadPropertyTypes,
  })

  // Une page au-delà de la dernière (un lien périmé) : retour à la dernière page qui existe.
  const lastPage = data ? Math.max(data.pageCount, FIRST_PAGE) : null
  useEffect(() => {
    if (lastPage !== null && page > lastPage) setParams({ page: lastPage })
  }, [lastPage, page, setParams])

  return {
    view,
    isContractsView,
    canReadContracts,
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
    isPending: isEnabled && isPending,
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
    propertyTypes: propertyTypes.data?.items ?? NO_PROPERTY_TYPES,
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
