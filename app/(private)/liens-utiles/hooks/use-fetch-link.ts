"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchLinkApi } from "../services/links.api"
import { LINKS } from "../services/links.queries"

export function useFetchLink(id: string) {
  return useQuery({
    queryKey: LINKS.detail(id),
    queryFn: ({ signal }) => fetchLinkApi(id, signal),
  })
}
