"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchManagedGalleryApi } from "../services/gallery.api"
import { MANAGED_GALLERY } from "../services/gallery.queries"

// La galerie du back-office (`manage-catalog:read`) : catégories masquées et biens hors ligne compris, dans l'ordre.
export function useFetchManagedGallery() {
  return useQuery({
    queryKey: MANAGED_GALLERY.collection,
    queryFn: ({ signal }) => fetchManagedGalleryApi(signal),
  })
}
