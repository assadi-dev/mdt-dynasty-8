"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListDecoratorsDto } from "@/features/decorators/dto/schema"

import { fetchDecoratorCollectionApi } from "../services/decorators.api"
import { DECORATORS } from "../services/decorators.queries"

// `query` : une page, un tri, une recherche. Sans `query`, les valeurs par défaut de l'API. Ne connaît pas
// l'URL : réutilisable hors du tableau (la page publique des décorateurs, un widget).
export function useFetchDecoratorCollection(query: ListDecoratorsDto = {}) {
  return useQuery({
    queryKey: DECORATORS.collectionPage(query),
    queryFn: ({ signal }) => fetchDecoratorCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, le tableau garde les lignes affichées au lieu de repasser en
    // squelette.
    placeholderData: keepPreviousData,
  })
}
