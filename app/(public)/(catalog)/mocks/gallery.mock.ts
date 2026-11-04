import type {
  Gallery,
  GalleryCategory,
  GalleryProperty,
  GalleryQueryDto,
} from "@/features/gallery/dto/schema"

// Données fictives de la section « Explorer par Catégorie » (maquette `WMevK`), en attendant la feature `gallery` et la
// lecture publique des biens (cf. maquette/decisions/accueil-catalogue.md §7). Elles ont la forme exacte de
// `GET /api/v1/gallery` : le jour où la route existe, seuls ce dossier et `services/gallery.api.ts` changent.
//
// **Le mock est la voie par défaut** : la route n'existe pas encore. `NEXT_PUBLIC_USE_GALLERY_MOCK=false` appelle la
// vraie. Il n'est importé que par `services/gallery.api.ts`.
export const USE_GALLERY_MOCK =
  process.env.NEXT_PUBLIC_USE_GALLERY_MOCK !== "false"

// Les photos sont celles de la maquette, recompressées (`public/mocks/properties/`).
const cover = (slug: string) => `/mocks/properties/${slug}.jpg`

// Les trois catégories dessinées dans la maquette, quatre biens chacune (un réservé, un loué), et les nombres de
// biens disponibles qu'elle affiche (24, 12, 18) : bien plus que les quatre montrés, « Tout voir » mène au reste.
const GALLERY: Gallery = [
  {
    id: "villas-domaines",
    name: "Villas & Domaines",
    availableCount: 24,
    properties: [
      {
        id: "gallery-villa-aurore",
        name: "Villa Aurore",
        address: "Chemin des Cyprès, Cap Ferrat · Côte d'Azur",
        status: "available",
        coverUrl: cover("villa-aurore"),
      },
      {
        id: "gallery-villa-celeste",
        name: "Villa Céleste",
        address: "Route de la Crête, Tongva Hills",
        status: "available",
        coverUrl: cover("villa-celeste"),
      },
      {
        id: "gallery-domaine-des-cypres",
        name: "Domaine des Cyprès",
        address: "Allée des Cyprès, Richman",
        status: "reserved",
        coverUrl: cover("domaine-des-cypres"),
      },
      {
        id: "gallery-villa-solaria",
        name: "Villa Solaria",
        address: "Avenue du Soleil, Vinewood Hills",
        status: "available",
        coverUrl: cover("villa-solaria"),
      },
    ],
  },
  {
    id: "penthouses-duplex",
    name: "Penthouses & Duplex",
    availableCount: 12,
    properties: [
      {
        id: "gallery-penthouse-belvedere",
        name: "Penthouse Belvédère",
        address: "Boulevard de la Corniche, Vinewood Hills",
        status: "available",
        coverUrl: cover("penthouse-belvedere"),
      },
      {
        id: "gallery-duplex-horizon",
        name: "Duplex Horizon",
        address: "Avenue des Lumières, Rockford Hills",
        status: "available",
        coverUrl: cover("duplex-horizon"),
      },
      {
        id: "gallery-penthouse-odeon",
        name: "Penthouse Odéon",
        address: "Place de l'Odéon, Rockford Hills",
        status: "reserved",
        coverUrl: cover("penthouse-odeon"),
      },
      {
        id: "gallery-loft-atelier-sud",
        name: "Loft Atelier Sud",
        address: "Rue de la Fonderie, Strawberry",
        status: "available",
        coverUrl: cover("loft-atelier-sud"),
      },
    ],
  },
  {
    id: "maisons-de-ville",
    name: "Maisons de ville",
    availableCount: 18,
    properties: [
      {
        id: "gallery-maison-perrine",
        name: "Maison Perrine",
        address: "Route des Érables, Paleto Bay",
        status: "available",
        coverUrl: cover("maison-perrine"),
      },
      {
        id: "gallery-maison-bluv-est",
        name: "Maison Bluv Est",
        address: "Rue du Marché, Mirror Park",
        status: "available",
        coverUrl: cover("maison-bluv-est"),
      },
      {
        id: "gallery-hotel-vasseur",
        name: "Hôtel Vasseur",
        address: "Quai Vasseur, Del Perro",
        status: "rented",
        coverUrl: cover("hotel-vasseur"),
      },
      {
        id: "gallery-maison-des-remparts",
        name: "Maison des Remparts",
        address: "Rue des Remparts, Vespucci",
        status: "available",
        coverUrl: cover("maison-des-remparts"),
      },
    ],
  },
]

// Sans accent, sans casse : « cypres » retrouve « Cyprès ».
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

// Chaque mot de la recherche doit se retrouver dans le nom ou l'adresse du bien, comme la recherche des listes
// (`convention-code-metier.md` §7).
function matches(
  property: GalleryProperty,
  { search, availability }: GalleryQueryDto
) {
  if (availability === "available" && property.status !== "available") {
    return false
  }
  if (availability === "unavailable" && property.status === "available") {
    return false
  }
  const words = normalize(search ?? "")
    .split(/\s+/)
    .filter(Boolean)
  const haystack = normalize(`${property.name} ${property.address}`)
  return words.every((word) => haystack.includes(word))
}

// Async, comme la route : l'appelant ne voit pas la différence. Une copie, pour qu'un test qui modifie la liste
// n'abîme pas le suivant. Une catégorie dont aucun bien ne répond aux filtres n'est pas rendue, comme la route.
async function collections(query: GalleryQueryDto = {}): Promise<Gallery> {
  return GALLERY.filter(
    (category) => !query.categoryId || category.id === query.categoryId
  )
    .map((category): GalleryCategory => ({
      ...category,
      properties: category.properties
        .filter((property) => matches(property, query))
        .map((property) => ({ ...property })),
    }))
    .filter((category) => category.properties.length > 0)
}

export const GalleryMock = { collections }
