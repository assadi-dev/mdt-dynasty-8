import type {
  FeaturedProperties,
  FeaturedProperty,
} from "@/features/featured-properties/dto/schema"

// Données fictives de la section « Nos Biens d'Exception » (maquette `M7QSV4`), pour juger la mise en page. Elles ont la
// forme exacte de `GET /api/v1/featured-properties` et ne servent que si `NEXT_PUBLIC_USE_FEATURED_PROPERTIES_MOCK=true`
// (cf. `USE_FEATURED_PROPERTIES_MOCK`, `services/featured-properties.api.ts`, le seul à importer ce fichier).

// Les photos sont celles de la maquette, recompressées (`public/mocks/properties/`).
const FEATURED: FeaturedProperties = [
  {
    id: "featured-villa-aurore",
    name: "Villa Aurore",
    tagline: "Terrasse de pierre, bassin à débordement.",
    address: "Chemin des Cyprès, Cap Ferrat · Côte d'Azur",
    isFurnished: true,
    chestType: "chest",
    chestCapacity: 350,
    coverUrl: "/mocks/properties/villa-aurore.jpg",
  },
  {
    id: "featured-penthouse-belvedere",
    name: "Penthouse Belvédère",
    tagline: "Toit-terrasse sur la baie, bassin et foyer.",
    address: "Boulevard de la Corniche, Vinewood Hills",
    isFurnished: true,
    chestType: "chest",
    chestCapacity: 200,
    coverUrl: "/mocks/properties/penthouse-belvedere.jpg",
  },
  {
    id: "featured-maison-perrine",
    name: "Maison Perrine",
    tagline: "Maison de bois, jardin et allée de pierre.",
    address: "Route des Érables, Paleto Bay",
    isFurnished: false,
    chestType: "onRequest",
    chestCapacity: 0,
    coverUrl: "/mocks/properties/maison-perrine.jpg",
  },
  {
    id: "featured-loft-atelier-sud",
    name: "Loft Atelier Sud",
    tagline: "Volumes d'atelier, verrières et briques.",
    address: "Rue de la Fonderie, Strawberry",
    isFurnished: true,
    chestType: "none",
    chestCapacity: 0,
    coverUrl: "/mocks/properties/loft-atelier-sud.jpg",
  },
  {
    id: "featured-duplex-horizon",
    name: "Duplex Horizon",
    tagline: "Façade vitrée et garage sur deux niveaux.",
    address: "Avenue des Lumières, Rockford Hills",
    isFurnished: false,
    chestType: "chest",
    chestCapacity: 120,
    coverUrl: "/mocks/properties/duplex-horizon.jpg",
  },
]

// Async, comme la route : l'appelant ne voit pas la différence. Une copie, pour qu'un test qui modifie la liste
// n'abîme pas le suivant.
async function collections(): Promise<FeaturedProperties> {
  return FEATURED.map((property): FeaturedProperty => ({ ...property }))
}

export const FeaturedPropertiesMock = { collections }
