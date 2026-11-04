import type { Gallery, GalleryCategory } from "@/features/gallery/dto/schema"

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
        status: "available",
        coverUrl: cover("villa-aurore"),
      },
      {
        id: "gallery-villa-celeste",
        name: "Villa Céleste",
        status: "available",
        coverUrl: cover("villa-celeste"),
      },
      {
        id: "gallery-domaine-des-cypres",
        name: "Domaine des Cyprès",
        status: "reserved",
        coverUrl: cover("domaine-des-cypres"),
      },
      {
        id: "gallery-villa-solaria",
        name: "Villa Solaria",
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
        status: "available",
        coverUrl: cover("penthouse-belvedere"),
      },
      {
        id: "gallery-duplex-horizon",
        name: "Duplex Horizon",
        status: "available",
        coverUrl: cover("duplex-horizon"),
      },
      {
        id: "gallery-penthouse-odeon",
        name: "Penthouse Odéon",
        status: "reserved",
        coverUrl: cover("penthouse-odeon"),
      },
      {
        id: "gallery-loft-atelier-sud",
        name: "Loft Atelier Sud",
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
        status: "available",
        coverUrl: cover("maison-perrine"),
      },
      {
        id: "gallery-maison-bluv-est",
        name: "Maison Bluv Est",
        status: "available",
        coverUrl: cover("maison-bluv-est"),
      },
      {
        id: "gallery-hotel-vasseur",
        name: "Hôtel Vasseur",
        status: "rented",
        coverUrl: cover("hotel-vasseur"),
      },
      {
        id: "gallery-maison-des-remparts",
        name: "Maison des Remparts",
        status: "available",
        coverUrl: cover("maison-des-remparts"),
      },
    ],
  },
]

// Async, comme la route : l'appelant ne voit pas la différence. Une copie, pour qu'un test qui modifie la liste
// n'abîme pas le suivant.
async function collections(): Promise<Gallery> {
  return GALLERY.map((category): GalleryCategory => ({
    ...category,
    properties: category.properties.map((property) => ({ ...property })),
  }))
}

export const GalleryMock = { collections }
