"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchClientApi } from "../services/clients.api"
import { CLIENTS } from "../services/clients.queries"

export function useFetchClient(id: string) {
  return useQuery({
    queryKey: CLIENTS.detail(id),
    queryFn: ({ signal }) => fetchClientApi(id, signal),
  })
}
