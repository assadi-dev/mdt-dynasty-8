"use client"

import {
  parseAsBoolean,
  parseAsInteger,
  parseAsNumberLiteral,
  parseAsString,
  useQueryStates,
} from "nuqs"
import { useEffect } from "react"

import type { Link, ListLinksDto } from "@/features/links/dto/schema"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

import { useFetchLinkCollection } from "./use-fetch-link-collection"

// « Éléments par page » : 15 par défaut, cinq lignes de trois cartes.
export const LINK_PAGE_SIZES = [15, 30, 60] as const
const DEFAULT_PAGE_SIZE = 15
const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1

// Par titre, de A à Z, dans chaque groupe : l'API met toujours les liens publics de la direction
// avant les liens personnels. Pas de tri choisi par l'utilisateur (une liste en cartes n'a pas
// d'en-têtes de colonnes).
const ORDER_BY = "title"
const ORDER_DIRECTION = "asc"

// L'état de la liste vit dans l'URL, sous les noms du DTO de liste : un lien partagé ou le bouton
// retour rouvrent la liste telle quelle. Les valeurs par défaut n'y sont pas écrites ; `isPublic`
// absent veut dire « tous les liens ».
const PARSERS = {
  page: parseAsInteger.withDefault(FIRST_PAGE),
  pageSize:
    parseAsNumberLiteral(LINK_PAGE_SIZES).withDefault(DEFAULT_PAGE_SIZE),
  search: parseAsString.withDefault(""),
  // Le type : `true` les liens de l'agence, `false` les liens personnels, absent tous.
  isPublic: parseAsBoolean,
}

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la
// requête charge.
const NO_LINKS: Link[] = []

// La liste des liens : son état d'URL (page, taille de page, recherche) donne la requête de la
// page affichée (cf. `convention-requetes.md` §6).
export function useLinksList() {
  const [params, setParams] = useQueryStates(PARSERS)
  const { page, pageSize, search, isPublic } = params

  // La saisie met l'URL à jour tout de suite ; la requête attend une pause de frappe.
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS)

  const query: ListLinksDto = {
    page,
    pageSize,
    search: debouncedSearch,
    isPublic: isPublic ?? undefined,
    orderBy: ORDER_BY,
    orderDirection: ORDER_DIRECTION,
  }
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchLinkCollection(query)

  // Une page au-delà de la dernière (le dernier lien d'une page vient d'être supprimé, ou un lien
  // périmé) : retour à la dernière page qui existe.
  const lastPage = data ? Math.max(data.pageCount, FIRST_PAGE) : null
  useEffect(() => {
    if (lastPage !== null && page > lastPage) setParams({ page: lastPage })
  }, [lastPage, page, setParams])

  return {
    links: data?.items ?? NO_LINKS,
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
        pageSize: LINK_PAGE_SIZES.find((size) => size === next) ?? null,
        page: null,
      }),

    search,
    // La frappe remplace l'entrée d'historique plutôt que d'en empiler une par touche ; elle
    // ramène à la première page.
    setSearch: (next: string) =>
      setParams({ search: next, page: null }, { history: "replace" }),

    // Un filtre ramène à la première page, comme la recherche.
    isPublic,
    setIsPublic: (next: boolean | null) =>
      setParams({ isPublic: next, page: null }),

    // Une recherche ou un filtre qui ne laisse aucun lien : « Aucun résultat » et de quoi tout effacer.
    isFiltered: search.trim() !== "" || isPublic !== null,
    resetFilters: () => setParams({ search: null, isPublic: null, page: null }),
  }
}
