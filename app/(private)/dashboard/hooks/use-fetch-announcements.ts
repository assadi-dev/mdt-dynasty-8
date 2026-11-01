"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchAnnouncementsApi } from "../services/announcements.api"
import { ANNOUNCEMENTS } from "../services/announcements.queries"

// Les annonces de la carte « Annonces ».
export function useFetchAnnouncements() {
  return useQuery({
    queryKey: ANNOUNCEMENTS.collection,
    queryFn: fetchAnnouncementsApi,
  })
}
