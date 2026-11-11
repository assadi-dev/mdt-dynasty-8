"use client"

import { useQuery } from "@tanstack/react-query"

import type { GtaPosition } from "@/components/shared/Map/gta-coordinates"
import { findGtaAddress } from "@/components/shared/Map/gta-places"

import { GTA_ADDRESS } from "../services/catalog-property.queries"

// L'adresse lisible d'un repère (« Prosperity St, Del Perro »), tirée de la position et non de l'adresse libre du bien
// (jamais exposée). Les polygones des rues et des quartiers se chargent depuis GitHub, dans le navigateur seulement
// (`decisions/carte.md`) : la légende arrive après la carte. Elle ne change jamais pour une position donnée ; un échec ne
// se réessaie pas (la légende reste simplement absente). `""` : aucun lieu connu à cette position (en mer).
export function useGtaAddress([x, y]: GtaPosition) {
  return useQuery({
    queryKey: GTA_ADDRESS.detail(x, y),
    queryFn: () => findGtaAddress([x, y]),
    staleTime: Infinity,
    retry: false,
  })
}
