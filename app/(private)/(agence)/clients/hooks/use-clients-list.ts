"use client"

import {
  parseAsBoolean,
  parseAsInteger,
  parseAsNumberLiteral,
  parseAsString,
  useQueryStates,
} from "nuqs"
import { useEffect } from "react"

import type { Client, ListClientsDto } from "@/features/clients/dto/schema"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

import { useFetchClientCollection } from "./use-fetch-client-collection"

// « Éléments par page » : 15 par défaut, cinq lignes de trois cartes.
export const CLIENT_PAGE_SIZES = [15, 30, 60] as const
const DEFAULT_PAGE_SIZE = 15
const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1

// Un annuaire : par nom, de A à Z. Pas de tri choisi par l'utilisateur (une liste en cartes n'a
// pas d'en-têtes de colonnes) ; l'API, elle, sait trier par prénom et par date.
const ORDER_BY = "createdAt"
const ORDER_DIRECTION = "desc"

// L'état de la liste vit dans l'URL, sous les noms du DTO de liste : un lien partagé ou le bouton
// retour rouvrent la liste telle quelle. Les valeurs par défaut n'y sont pas écrites ; `isDead`
// absent veut dire « tous les clients » (`false` : les actifs, `true` : les décédés).
const PARSERS = {
  page: parseAsInteger.withDefault(FIRST_PAGE),
  pageSize:
    parseAsNumberLiteral(CLIENT_PAGE_SIZES).withDefault(DEFAULT_PAGE_SIZE),
  search: parseAsString.withDefault(""),
  isDead: parseAsBoolean,
}

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la
// requête charge.
const NO_CLIENTS: Client[] = []

// La liste des clients : son état d'URL (page, taille de page, recherche) donne la requête de la
// page affichée (cf. `convention-requetes.md` §6).
export function useClientsList() {
  const [params, setParams] = useQueryStates(PARSERS)
  const { page, pageSize, search, isDead } = params

  // La saisie met l'URL à jour tout de suite ; la requête attend une pause de frappe.
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS)

  const query: ListClientsDto = {
    page,
    pageSize,
    search: debouncedSearch,
    isDead: isDead ?? undefined,
    orderBy: ORDER_BY,
    orderDirection: ORDER_DIRECTION,
  }
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchClientCollection(query)

  // Une page au-delà de la dernière (le dernier client d'une page vient d'être supprimé, ou un
  // lien périmé) : retour à la dernière page qui existe.
  const lastPage = data ? Math.max(data.pageCount, FIRST_PAGE) : null
  useEffect(() => {
    if (lastPage !== null && page > lastPage) setParams({ page: lastPage })
  }, [lastPage, page, setParams])

  return {
    clients: data?.items ?? NO_CLIENTS,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    page,
    pageSize,
    isPending,
    isError,
    // Une autre page ou une autre recherche charge : les cartes affichées sont celles d'avant.
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,

    setPage: (next: number) => setParams({ page: next }),
    // Changer la taille de page ramène à la première page : la page courante n'existe peut-être plus.
    setPageSize: (next: number) =>
      setParams({
        pageSize: CLIENT_PAGE_SIZES.find((size) => size === next) ?? null,
        page: null,
      }),

    search,
    // La frappe remplace l'entrée d'historique plutôt que d'en empiler une par touche ; elle
    // ramène à la première page.
    setSearch: (next: string) =>
      setParams({ search: next, page: null }, { history: "replace" }),

    // Un filtre ramène à la première page, comme la recherche.
    isDead,
    setIsDead: (next: boolean | null) =>
      setParams({ isDead: next, page: null }),

    // Une recherche ou un filtre qui ne laisse aucun client : « Aucun résultat » et de quoi tout
    // effacer.
    isFiltered: search.trim() !== "" || isDead !== null,
    resetFilters: () => setParams({ search: null, isDead: null, page: null }),
  }
}
