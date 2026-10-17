"use client"

import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query"

import type {
  ActivityFilter,
  ActivityPeriod,
} from "@/features/audit/dto/schema"

import {
  getActivitySummaryAction,
  listActivitiesAction,
} from "../services/activities-action"

export type ActivityFilters = {
  type: ActivityFilter
  search: string
  period: ActivityPeriod
}

// `userId` dans les clés : le client de requêtes vit tant que l'onglet reste ouvert, un
// autre compte connecté sans rechargement ne doit pas voir le cache du précédent.
export const activitiesKeys = {
  summary: (userId: string, period: ActivityPeriod) =>
    ["profile", userId, "activities", "summary", period] as const,
  list: (userId: string, filters: ActivityFilters) =>
    ["profile", userId, "activities", "list", filters] as const,
}

export function useActivitySummary(userId: string, period: ActivityPeriod) {
  return useQuery({
    queryKey: activitiesKeys.summary(userId, period),
    queryFn: () => getActivitySummaryAction({ period }),
    placeholderData: keepPreviousData,
  })
}

// Pages de 8 : `fetchNextPage` charge la suite (« Charger plus »).
export function useActivityFeed(userId: string, filters: ActivityFilters) {
  return useInfiniteQuery({
    queryKey: activitiesKeys.list(userId, filters),
    queryFn: ({ pageParam }) =>
      listActivitiesAction({ ...filters, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    placeholderData: keepPreviousData,
  })
}
