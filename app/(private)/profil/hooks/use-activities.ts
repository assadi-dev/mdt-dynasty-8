"use client"

import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query"

import type { ActivityType } from "@/features/audit/dto/schema"
import type { Period } from "@/lib/period"

import {
  getActivitySummaryAction,
  listActivitiesAction,
} from "../services/activities-action"

// Les filtres du journal : les catégories choisies (aucune = toutes celles du profil), la recherche et la plage de jours
// (`null` : sans borne).
export type ActivityFilters = {
  types: ActivityType[]
  search: string
  period: Period
}

// Une borne absente part sans clé : le serveur n'en pose pas.
const toRange = ({ from, to }: Period) => ({
  from: from ?? undefined,
  to: to ?? undefined,
})

// `userId` dans les clés : le client de requêtes vit tant que l'onglet reste ouvert, un
// autre compte connecté sans rechargement ne doit pas voir le cache du précédent.
export const activitiesKeys = {
  summary: (userId: string, period: Period) =>
    ["profile", userId, "activities", "summary", period] as const,
  list: (userId: string, filters: ActivityFilters) =>
    ["profile", userId, "activities", "list", filters] as const,
}

export function useActivitySummary(userId: string, period: Period) {
  return useQuery({
    queryKey: activitiesKeys.summary(userId, period),
    queryFn: () => getActivitySummaryAction(toRange(period)),
    placeholderData: keepPreviousData,
  })
}

// Pages de 8 : `fetchNextPage` charge la suite (« Charger plus »).
export function useActivityFeed(userId: string, filters: ActivityFilters) {
  return useInfiniteQuery({
    queryKey: activitiesKeys.list(userId, filters),
    queryFn: ({ pageParam }) =>
      listActivitiesAction({
        types: filters.types,
        search: filters.search,
        ...toRange(filters.period),
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    placeholderData: keepPreviousData,
  })
}
