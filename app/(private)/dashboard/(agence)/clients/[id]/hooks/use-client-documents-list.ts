"use client"

import {
  parseAsInteger,
  parseAsNumberLiteral,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs"
import { useEffect } from "react"

import type {
  ClientDocument,
  ListClientDocumentsDto,
} from "@/features/client-documents/dto/schema"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

import { CLIENT_VIEWS, DEFAULT_CLIENT_VIEW } from "../types/contract"
import { useFetchClientDocuments } from "./use-fetch-client-documents"

// « Éléments par page » : 5 par défaut, comme la maquette.
export const DOCUMENT_PAGE_SIZES = [5, 10, 20] as const
const DEFAULT_PAGE_SIZE = 5
const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1

// La vue, la page, sa taille et la recherche vivent dans l'URL (`?view=documents&page=2&search=mandat`) : un
// lien partagé ou « précédent » rouvrent la fiche telle quelle. Les paramètres sont ceux de la vue Contrats
// (`useClientContractsList`), qui les remet à zéro quand on change d'onglet : une seule vue est ouverte à la fois,
// l'autre n'envoie aucune requête.
const PARSERS = {
  view: parseAsStringLiteral(CLIENT_VIEWS).withDefault(DEFAULT_CLIENT_VIEW),
  page: parseAsInteger.withDefault(FIRST_PAGE),
  pageSize:
    parseAsNumberLiteral(DOCUMENT_PAGE_SIZES).withDefault(DEFAULT_PAGE_SIZE),
  search: parseAsString.withDefault(""),
}

const NO_DOCUMENTS: ClientDocument[] = []

// Le panneau Documents de la fiche d'un client : la page affichée, sa taille et la recherche (cf.
// `convention-requetes.md` §6). Pas de tri choisi : les plus récents d'abord (le défaut de l'API).
export function useClientDocumentsList(clientId: string) {
  const [params, setParams] = useQueryStates(PARSERS)
  const { view, page, pageSize, search } = params

  const isDocumentsView = view === "documents"
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS)

  const query: ListClientDocumentsDto = {
    page,
    pageSize,
    search: debouncedSearch,
  }
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchClientDocuments(clientId, query, { enabled: isDocumentsView })

  // Une page au-delà de la dernière (le dernier document d'une page vient d'être supprimé, un lien périmé) :
  // retour à la dernière page qui existe.
  const lastPage = data ? Math.max(data.pageCount, FIRST_PAGE) : null
  useEffect(() => {
    if (isDocumentsView && lastPage !== null && page > lastPage) {
      setParams({ page: lastPage })
    }
  }, [isDocumentsView, lastPage, page, setParams])

  return {
    isDocumentsView,

    documents: data?.items ?? NO_DOCUMENTS,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    page,
    pageSize,
    isPending: isDocumentsView && isPending,
    isError,
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,

    setPage: (next: number) => setParams({ page: next }),
    setPageSize: (next: number) =>
      setParams({
        pageSize: DOCUMENT_PAGE_SIZES.find((size) => size === next) ?? null,
        page: null,
      }),

    search,
    // Une recherche ramène en première page ; la frappe remplace l'entrée d'historique au lieu d'en empiler une.
    setSearch: (next: string) =>
      setParams({ search: next, page: null }, { history: "replace" }),
    isFiltered: search.trim() !== "",
    resetFilters: () => setParams({ search: null, page: null }),
  }
}
