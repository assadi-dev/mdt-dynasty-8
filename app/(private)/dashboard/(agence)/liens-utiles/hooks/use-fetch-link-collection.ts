"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListLinksDto } from "@/features/links/dto/schema"

import { fetchLinkCollectionApi } from "../services/links.api"
import { LINKS } from "../services/links.queries"

// `query` : une page, une recherche, un tri. Sans `query`, les valeurs par défaut de l'API. Ne
// connaît pas l'URL : réutilisable hors de la page (liste déroulante, widget).
export function useFetchLinkCollection(query: ListLinksDto = {}) {
  return useQuery({
    queryKey: LINKS.collectionPage(query),
    queryFn: ({ signal }) => fetchLinkCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, la liste garde les cartes affichées au lieu de
    // repasser en squelette.
    placeholderData: keepPreviousData,
  })
}
