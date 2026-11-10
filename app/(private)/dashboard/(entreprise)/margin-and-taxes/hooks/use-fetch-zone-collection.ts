"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { Forbidden } from "@/core/http/http-errors"
import type { ListZonesDto } from "@/features/zones/dto/schema"

import { fetchZoneCollectionApi } from "../services/zones.api"
import { ZONES } from "../services/zones.queries"

// Réessais par défaut de TanStack Query : le dernier échec est rendu après trois nouvelles tentatives.
const MAX_RETRIES = 3

// `query` : une page, un tri et une recherche. Sans `query`, les valeurs par défaut de l'API. Ne
// connaît pas l'URL : réutilisable hors du tableau (liste déroulante, filtre, champ de formulaire).
// `skipRetryWhenForbidden` : un refus (pas de `zone:read`) ne change pas en réessayant, il se rend tout de suite au lieu
// de laisser le champ ou le filtre en chargement le temps des nouvelles tentatives (le tableau garde les réessais
// par défaut, `retry` n'est pas posé sinon : il écraserait celui du client).
export function useFetchZoneCollection(
  query: ListZonesDto = {},
  { skipRetryWhenForbidden = false }: { skipRetryWhenForbidden?: boolean } = {}
) {
  return useQuery({
    queryKey: ZONES.collectionPage(query),
    queryFn: ({ signal }) => fetchZoneCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, le tableau garde les lignes affichées au lieu de
    // repasser en squelette.
    placeholderData: keepPreviousData,
    ...(skipRetryWhenForbidden
      ? {
          retry: (failureCount: number, error: Error) =>
            !(error instanceof Forbidden) && failureCount < MAX_RETRIES,
        }
      : {}),
  })
}
