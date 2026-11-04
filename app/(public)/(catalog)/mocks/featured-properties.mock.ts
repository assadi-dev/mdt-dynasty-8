import type {
  FeaturedProperties,
  FeaturedProperty,
} from "@/features/featured-properties/dto/schema"

// Données fictives de la section « Nos Biens d'Exception » (maquette `M7QSV4`), en attendant la feature
// `featured-properties` et la lecture publique des biens (cf. maquette/decisions/accueil-catalogue.md §7 et
// §13). Elles ont la forme exacte de `GET /api/v1/featured-properties` : le jour où la route existe, seuls
// ce dossier et `services/featured-properties.api.ts` changent.
//
// **Le mock est la voie par défaut** : la route n'existe pas encore. `NEXT_PUBLIC_USE_FEATURED_PROPERTIES_MOCK=false`
// appelle la vraie. Il n'est importé que par `services/featured-properties.api.ts`.
export const USE_FEATURED_PROPERTIES_MOCK =
  process.env.NEXT_PUBLIC_USE_FEATURED_PROPERTIES_MOCK !== "false"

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
