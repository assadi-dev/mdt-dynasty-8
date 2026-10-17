"use client"

import {
  parseAsBoolean,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs"
import { useEffect } from "react"

import {
  CLIENT_GENDERS,
  type Client,
  type ListClientsDto,
} from "@/features/clients/dto/schema"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

import { useFetchClientCollection } from "./use-fetch-client-collection"

// 12 cartes : 2, 3 ou 4 par ligne, la dernière ligne est toujours pleine.
const PAGE_SIZE = 12
const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1

// Un annuaire : par nom, de A à Z. Pas de tri choisi par l'utilisateur (une liste en cartes n'a
// pas d'en-têtes de colonnes) ; l'API, elle, sait trier par prénom et par date.
const ORDER_BY = "lastName"
const ORDER_DIRECTION = "asc"

// L'état de la liste vit dans l'URL, sous les noms du DTO de liste : un lien partagé ou le bouton
// retour rouvrent la liste telle quelle. Les valeurs par défaut n'y sont pas écrites.
const PARSERS = {
  page: parseAsInteger.withDefault(FIRST_PAGE),
  search: parseAsString.withDefault(""),
  gender: parseAsStringLiteral(CLIENT_GENDERS),
  isDead: parseAsBoolean,
}

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la
// requête charge.
const NO_CLIENTS: Client[] = []

export type ClientFilters = {
  search: string
  gender: Client["gender"] | null
  isDead: boolean | null
}

// La liste des clients : son état d'URL (page, recherche, filtres) donne la requête de la page
// affichée (cf. `convention-requetes.md` §6).
export function useClientsList() {
  const [params, setParams] = useQueryStates(PARSERS)
  const { page, search, gender, isDead } = params

  // La saisie met l'URL à jour tout de suite ; la requête attend une pause de frappe.
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS)

  const query: ListClientsDto = {
    page,
    pageSize: PAGE_SIZE,
    search: debouncedSearch,
    gender: gender ?? undefined,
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

  const filters: ClientFilters = { search, gender, isDead }

  return {
    clients: data?.items ?? NO_CLIENTS,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    page,
    pageSize: PAGE_SIZE,
    isPending,
    isError,
    // Une autre page ou un autre filtre charge : les cartes affichées sont celles d'avant.
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,

    setPage: (next: number) => setParams({ page: next }),

    filters,
    // Changer la recherche ou un filtre ramène à la première page. La frappe remplace l'entrée
    // d'historique plutôt que d'en empiler une par touche.
    setFilters: (patch: Partial<ClientFilters>) =>
      setParams(
        { ...patch, page: null },
        { history: "search" in patch ? "replace" : "push" }
      ),
    hasFilters: search.trim() !== "" || gender !== null || isDead !== null,
    resetFilters: () =>
      setParams({ search: null, gender: null, isDead: null, page: null }),
  }
}
