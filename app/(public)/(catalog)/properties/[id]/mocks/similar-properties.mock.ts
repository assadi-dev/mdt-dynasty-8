import { NotFound } from "@/core/http/http-errors"
import type { CatalogProperty } from "@/features/properties/dto/schema"

// Données fictives de la section « Biens similaires » de la fiche (`/properties/[id]`) : **aucune route n'existe encore**
// (cf. `services/similar-properties.api.ts`, seul fichier qui importe celui-ci). Elles ont la forme des cartes du
// catalogue (`CatalogProperty`, celle de `PropertyGalleryCard`) et celle de la future route `GET …/similar`.
//
// **Limite connue** : leurs ids sont fictifs, le bouton de chaque carte mène donc à la page « introuvable » de la fiche.

// Les photos sont celles de la maquette, recompressées (`public/mocks/properties/`), comme la Galerie de l'accueil.
const cover = (slug: string) => `/mocks/properties/${slug}.jpg`

// Le nombre de biens similaires que la section montre (une rangée de la grille sur grand écran).
export const SIMILAR_PROPERTIES_LIMIT = 4

const PROPERTIES: CatalogProperty[] = [
  {
    id: "similar-villa-celeste",
    name: "Villa Céleste",
    status: "available",
    coverUrl: cover("villa-celeste"),
  },
  {
    id: "similar-domaine-des-cypres",
    name: "Domaine des Cyprès",
    status: "unavailable",
    coverUrl: cover("domaine-des-cypres"),
  },
  {
    id: "similar-villa-solaria",
    name: "Villa Solaria",
    status: "available",
    coverUrl: cover("villa-solaria"),
  },
  {
    id: "similar-penthouse-belvedere",
    name: "Penthouse Belvédère",
    status: "available",
    coverUrl: cover("penthouse-belvedere"),
  },
  {
    id: "similar-maison-perrine",
    name: "Maison Perrine",
    status: "available",
    coverUrl: cover("maison-perrine"),
  },
]

// Pour juger la page **sans** la section : `NEXT_PUBLIC_SIMILAR_PROPERTIES_MOCK_EMPTY=true` rend une liste vide pour tous
// les biens. Les tests passent plutôt par `collections` avec l'un des ids de `MOCK_IDS_WITHOUT_SIMILAR`.
const EMPTY = process.env.NEXT_PUBLIC_SIMILAR_PROPERTIES_MOCK_EMPTY === "true"

// Les biens pour lesquels le mock ne trouve aucun bien similaire (la section disparaît).
export const MOCK_IDS_WITHOUT_SIMILAR = ["sans-biens-similaires"] as const

const DELAY_MS = 150

// Async, avec un court délai, comme la future route : l'appelant ne voit pas la différence. Les biens similaires d'un bien,
// **le bien lui-même exclu**, `SIMILAR_PROPERTIES_LIMIT` au plus. Même erreur que la route pour un id vide (`NotFound`).
// Une copie : un test qui modifie la liste n'abîme pas le suivant.
async function collections(propertyId: string): Promise<CatalogProperty[]> {
  if (!propertyId.trim()) throw new NotFound("Bien introuvable.")
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
  if (EMPTY || MOCK_IDS_WITHOUT_SIMILAR.some((id) => id === propertyId)) {
    return []
  }
  return PROPERTIES.filter((property) => property.id !== propertyId)
    .slice(0, SIMILAR_PROPERTIES_LIMIT)
    .map((property) => ({ ...property }))
}

export const SimilarPropertiesMock = { collections }
