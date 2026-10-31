"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchPropertyApi } from "../services/properties.api"
import { PROPERTIES } from "../services/properties.queries"

export function useFetchProperty(id: string) {
  return useQuery({
    queryKey: PROPERTIES.detail(id),
    queryFn: ({ signal }) => fetchPropertyApi(id, signal),
  })
}
