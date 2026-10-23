"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListTeamDto } from "@/features/employees/dto/schema"

import { fetchTeamMemberCollectionApi } from "../services/team-members.api"
import { TEAM_MEMBERS } from "../services/team-members.queries"

// `query` : une page et une recherche. Sans `query`, les valeurs par défaut de l'API. Ne connaît pas
// l'URL : réutilisable hors du trombinoscope (liste déroulante, widget).
export function useFetchTeamMemberCollection(query: ListTeamDto = {}) {
  return useQuery({
    queryKey: TEAM_MEMBERS.collectionPage(query),
    queryFn: ({ signal }) => fetchTeamMemberCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, la grille garde ses cartes au lieu de repasser en
    // squelette.
    placeholderData: keepPreviousData,
  })
}
