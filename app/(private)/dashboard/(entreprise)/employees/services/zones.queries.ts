import type { ListZonesDto } from "@/features/zones/dto/schema"

const COLLECTION = ["zones", "collection"] as const

// Les clés des lectures de zones faites depuis la page Employés (la liste de choix de l'affectation). Quand
// la page Zones existera, ses clés viendront ici ou s'y alignent : `collection` est le préfixe de toutes
// les lectures de la liste, à invalider après une mutation.
export const ZONES = {
  collection: COLLECTION,
  collectionPage: (query: ListZonesDto) =>
    [...COLLECTION, "page", query] as const,
} as const
