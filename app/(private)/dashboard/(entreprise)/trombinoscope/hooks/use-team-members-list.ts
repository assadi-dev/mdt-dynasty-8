"use client"

import {
  parseAsInteger,
  parseAsNumberLiteral,
  parseAsString,
  useQueryStates,
} from "nuqs"
import { useEffect } from "react"

import type { ListTeamDto, TeamMember } from "@/features/employees/dto/schema"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

import { useFetchTeamMemberCollection } from "./use-fetch-team-member-collection"

// « Éléments par page » : 15 par défaut, trois lignes de cinq cartes (maquette « BO Trombinoscope V4 »).
export const TEAM_MEMBER_PAGE_SIZES = [15, 30, 60] as const
const DEFAULT_PAGE_SIZE = 15
const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1

// Le trombinoscope n'a qu'un ordre : la date de création, la plus récente d'abord (les derniers arrivés en premier).
// L'utilisateur n'en choisit pas (une grille de cartes n'a pas d'en-têtes de colonnes).
const ORDER_BY = "createdAt"
const ORDER_DIRECTION = "desc"

// L'état de la liste vit dans l'URL, sous les noms du DTO de liste : un lien partagé ou le bouton
// retour rouvrent la liste telle quelle. Les valeurs par défaut n'y sont pas écrites.
const PARSERS = {
  page: parseAsInteger.withDefault(FIRST_PAGE),
  pageSize: parseAsNumberLiteral(TEAM_MEMBER_PAGE_SIZES).withDefault(
    DEFAULT_PAGE_SIZE
  ),
  search: parseAsString.withDefault(""),
}

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la
// requête charge.
const NO_MEMBERS: TeamMember[] = []

// La liste du trombinoscope : son état d'URL (page, taille de page, recherche) donne la requête de la
// page affichée (cf. `convention-requetes.md` §6).
export function useTeamMembersList() {
  const [params, setParams] = useQueryStates(PARSERS)
  const { page, pageSize, search } = params

  // La saisie met l'URL à jour tout de suite ; la requête attend une pause de frappe.
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS)

  const query: ListTeamDto = {
    page,
    pageSize,
    search: debouncedSearch,
    orderBy: ORDER_BY,
    orderDirection: ORDER_DIRECTION,
  }
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchTeamMemberCollection(query)

  // Une page au-delà de la dernière (un lien périmé, un employé retiré entre-temps) : retour à la
  // dernière page qui existe.
  const lastPage = data ? Math.max(data.pageCount, FIRST_PAGE) : null
  useEffect(() => {
    if (lastPage !== null && page > lastPage) setParams({ page: lastPage })
  }, [lastPage, page, setParams])

  return {
    members: data?.items ?? NO_MEMBERS,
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
        pageSize: TEAM_MEMBER_PAGE_SIZES.find((size) => size === next) ?? null,
        page: null,
      }),

    search,
    // La frappe remplace l'entrée d'historique plutôt que d'en empiler une par touche ; elle
    // ramène à la première page.
    setSearch: (next: string) =>
      setParams({ search: next, page: null }, { history: "replace" }),

    // Une recherche qui ne laisse aucun membre : « Aucun résultat » et de quoi l'effacer.
    isFiltered: search.trim() !== "",
    resetSearch: () => setParams({ search: null, page: null }),
  }
}
