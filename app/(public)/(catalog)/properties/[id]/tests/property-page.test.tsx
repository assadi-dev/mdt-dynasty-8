import {
  QueryClient,
  QueryClientProvider,
  type QueryClient as QueryClientType,
} from "@tanstack/react-query"
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { CARD_FRAME } from "@/app/(public)/catalog/lib/property-card-grid"
import { NotFound } from "@/core/http/http-errors"
import type {
  CatalogProperty,
  CatalogPropertyDetail,
} from "@/features/properties/dto/schema"
import { PropertiesServicesImpl } from "@/features/properties/services"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { getQueryClient } from "@/lib/query-client"
import { formatPrice } from "@/lib/property-format"

import { PropertyPageClient } from "../components/property-page-client"
import { toPhotoRail } from "../hooks/use-photo-viewer"
import Page, { generateMetadata } from "../page"
import { CATALOG_PROPERTY } from "../services/catalog-property.queries"

// Le service tire l'accès à la base : seuls `generateMetadata` et `page.tsx` l'appellent, on le remplace. Le navigateur,
// lui, passe par la route (`fetch`, remplacé dans chaque test qui relit la fiche).
vi.mock("@/features/properties/services", () => ({
  PropertiesServicesImpl: { catalogDetail: vi.fn(), catalogSimilar: vi.fn() },
}))

// Les métadonnées lisent l'environnement validé (absent des tests).
vi.mock("@/lib/page-metadata", () => ({ generateTitleMetadata: vi.fn() }))

// `notFound()` lève une erreur que Next intercepte ; ici, une erreur reconnaissable.
const NOT_FOUND_ERROR = "NEXT_NOT_FOUND"
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  notFound: vi.fn(() => {
    throw new Error(NOT_FOUND_ERROR)
  }),
}))

// La carte (Leaflet) ne se charge pas dans jsdom : une zone nommée suffit (une image quand elle est figée, comme la vraie),
// et on garde les props du dernier rendu pour les vérifier. La légende vient de `findGtaAddress`.
const gtaMap = vi.hoisted(() => ({
  props: undefined as Record<string, unknown> | undefined,
}))
vi.mock("@/components/shared/Map/gta-map", () => ({
  GtaMap: (props: { label?: string; interactive?: boolean }) => {
    gtaMap.props = props
    return (
      <div
        role={props.interactive === false ? "img" : "region"}
        aria-label={props.label}
      />
    )
  },
}))
vi.mock("@/components/shared/Map/gta-places", () => ({
  findGtaAddress: vi.fn(async () => "Prosperity St, Del Perro"),
}))

// La visionneuse de `react-photo-view` : une fenêtre qui dit quelle photo elle montre.
vi.mock("react-photo-view", () => ({
  PhotoSlider: ({
    visible,
    index,
    images,
  }: {
    visible: boolean
    index: number
    images: { key: string; src: string }[]
  }) =>
    visible ? (
      <div role="dialog" aria-label="Visionneuse">
        {`${index + 1} / ${images.length}`}
      </div>
    ) : null,
}))

const serverDetail = vi.mocked(PropertiesServicesImpl.catalogDetail)
const serverSimilar = vi.mocked(PropertiesServicesImpl.catalogSimilar)
const titleMetadata = vi.mocked(generateTitleMetadata)

const ID = "c2ae7c22-df4a-49df-b342-b634cd73f437"

const photos = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `media-${index + 1}`,
    url: `/api/v1/media?key=photos%2Fproperties%2F${index + 1}.jpg`,
  }))

// Les biens similaires que le service rend : `count` cartes du catalogue (la route en rend 5 au plus).
const similar = (count: number): CatalogProperty[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `similar-${index + 1}`,
    name: `Bien similaire ${index + 1}`,
    status: index % 2 === 0 ? "available" : "unavailable",
    coverUrl: `/api/v1/media?key=photos%2Fproperties%2Fsimilar-${index + 1}.jpg`,
  }))

function detail(
  overrides: Partial<CatalogPropertyDetail> = {}
): CatalogPropertyDetail {
  return {
    id: ID,
    name: "Villa Vespucci Beach",
    tagline: "Villa pieds dans l'eau",
    description: "Grande terrasse face à l'océan.",
    status: "available",
    typeName: "Villa",
    categoryName: "Prestige",
    photos: photos(3),
    mapView: {
      x: -1265.42,
      y: -812.77,
      center: [-1266.28, -811.58],
      zoom: 5,
    },
    prices: { rental: 250, sale: 30000 },
    address: "4 Vespucci Boulevard, Del Perro",
    storage: { type: "chest", capacity: 1500 },
    isFurnished: true,
    ...overrides,
  }
}

// Aucun appel réseau attendu au premier rendu : la fiche et les biens similaires sont préchargés par `page.tsx`.
function stubNetwork(
  route: () => Response | Promise<Response> = () =>
    Response.json({ message: "Inattendu." }, { status: 500 })
) {
  const fetchMock = vi.fn(async (_url: unknown) => route())
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

function renderWith(
  element: React.ReactNode,
  queryClient: QueryClientType = new QueryClient({
    // Les réglages du client de l'app : une donnée préchargée reste fraîche une minute.
    defaultOptions: { queries: { retry: false, staleTime: 60 * 1000 } },
  })
) {
  render(
    <QueryClientProvider client={queryClient}>{element}</QueryClientProvider>
  )
  return queryClient
}

// La page entière, comme Next la rend : `page.tsx` précharge, puis le client hydrate.
async function renderPage(id = ID) {
  const element = await Page({
    params: Promise.resolve({ id }),
    searchParams: Promise.resolve({}),
  })
  return renderWith(element)
}

beforeEach(() => {
  gtaMap.props = undefined
  // Dans jsdom, `page.tsx` précharge dans le client TanStack du navigateur, un singleton : sans ce vidage, la liste d'un test
  // (fraîche une minute) serait relue par les suivants.
  getQueryClient().clear()
  serverDetail.mockReset()
  serverSimilar.mockReset()
  // Par défaut, les 5 biens que la route rend : la section en montre 4.
  serverSimilar.mockResolvedValue(similar(5))
  titleMetadata.mockReset()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("rendu (préchargement serveur)", () => {
  test("l'en-tête, les prix, la galerie, la description, la localisation et les biens similaires, sans appel réseau", async () => {
    serverDetail.mockResolvedValue(detail())
    const fetchMock = stubNetwork()

    await renderPage()

    expect(serverDetail).toHaveBeenCalledWith(ID)
    expect(
      screen.getByRole("heading", { level: 1, name: "Villa Vespucci Beach" })
    ).toBeInTheDocument()
    // Le retour au catalogue, au-dessus de l'en-tête.
    expect(
      screen.getByRole("link", { name: "Retour au catalogue" })
    ).toHaveAttribute("href", "/properties")
    // L'en-tête (les cartes des biens similaires ont aussi leur état : on regarde la fiche seule).
    const fiche = screen.getByRole("article", { name: "Villa Vespucci Beach" })
    expect(within(fiche).getByText("Disponible")).toBeInTheDocument()
    expect(
      within(fiche).getByText("4 Vespucci Boulevard, Del Perro")
    ).toBeInTheDocument()
    // Les prix : la vente en grand, puis le loyer (l'espace des milliers est insécable : on compare le texte brut).
    expect(
      within(screen.getByLabelText("Prix du bien"))
        .getAllByRole("definition")
        .map((price) => price.textContent)
    ).toEqual([formatPrice(30000), formatPrice(250)])
    // Le résumé : la disponibilité, les prix et la taille de stockage, sans bouton de contact.
    const summary = screen.getByRole("region", { name: "Résumé du bien" })
    expect(
      within(summary)
        .getAllByRole("definition")
        .map((value) => value.textContent)
    ).toEqual(["Oui", formatPrice(30000), formatPrice(250), "1 500 kg"])
    expect(within(summary).queryByRole("link")).not.toBeInTheDocument()

    expect(
      screen.getByRole("button", { name: "Agrandir la photo 1 sur 3" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "À propos du bien" })
    ).toBeInTheDocument()
    expect(
      screen.getByText("Grande terrasse face à l'océan.")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Le quartier" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("region", {
        name: "Emplacement du bien sur la carte de Los Santos",
      })
    ).toBeInTheDocument()
    expect(
      await screen.findByText("Prosperity St, Del Perro")
    ).toBeInTheDocument()

    // Les biens similaires sont là dès le premier rendu : le service en a rendu 5, la section en montre quatre.
    expect(serverSimilar).toHaveBeenCalledWith(ID)
    const similarSection = screen.getByRole("region", {
      name: "Biens similaires",
    })
    expect(
      within(similarSection).getAllByRole("heading", { level: 3 })
    ).toHaveLength(4)

    // Pas de section « Caractéristiques », pas d'adresse libre.
    expect(screen.queryByText(/caractéristiques/i)).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test("un seul prix quand le mode n'en comprend qu'un : la vente seule", async () => {
    serverDetail.mockResolvedValue(
      detail({ prices: { rental: null, sale: 30000 } })
    )
    stubNetwork()

    await renderPage()

    expect(screen.getAllByText("Prix de vente")).toHaveLength(2)
    expect(screen.queryByText("Prix de location")).not.toBeInTheDocument()
  })

  test("un bien en location seule : son loyer en grand, sans prix de vente", async () => {
    serverDetail.mockResolvedValue(
      detail({ prices: { rental: 250, sale: null } })
    )
    stubNetwork()

    await renderPage()

    expect(
      within(screen.getByLabelText("Prix du bien"))
        .getAllByRole("definition")
        .map((price) => price.textContent)
    ).toEqual([formatPrice(250)])
    expect(screen.queryByText("Prix de vente")).not.toBeInTheDocument()
  })

  test("indisponible, sans adresse ni coffre : le badge, le texte d'attente et « Pas de coffre »", async () => {
    serverDetail.mockResolvedValue(
      detail({
        status: "unavailable",
        address: null,
        storage: { type: "none", capacity: null },
      })
    )
    stubNetwork()

    await renderPage()

    const fiche = screen.getByRole("article", { name: "Villa Vespucci Beach" })
    expect(within(fiche).getByText("Non disponible")).toBeInTheDocument()
    expect(
      within(fiche).getByText("Adresse non renseignée")
    ).toBeInTheDocument()
    const summary = screen.getByRole("region", { name: "Résumé du bien" })
    expect(within(summary).getByText("Non")).toBeInTheDocument()
    expect(within(summary).getByText("Pas de coffre")).toBeInTheDocument()
  })

  test("les pastilles : « Meublé » et le coffre avec sa capacité", async () => {
    serverDetail.mockResolvedValue(detail())
    stubNetwork()

    await renderPage()

    const fiche = screen.getByRole("article", { name: "Villa Vespucci Beach" })
    expect(within(fiche).getByText("Meublé")).toBeInTheDocument()
    // Testing Library ramène toute espace, l'espace insécable des milliers comprise, à une espace simple.
    expect(within(fiche).getByText("Coffre 1 500 kg")).toBeInTheDocument()
  })

  test("un coffre « sur demande » a sa pastille, sans « Meublé » pour un bien non meublé", async () => {
    serverDetail.mockResolvedValue(
      detail({
        isFurnished: false,
        storage: { type: "onRequest", capacity: null },
      })
    )
    stubNetwork()

    await renderPage()

    const fiche = screen.getByRole("article", { name: "Villa Vespucci Beach" })
    expect(within(fiche).getByText("Coffre sur demande")).toBeInTheDocument()
    expect(within(fiche).queryByText("Meublé")).not.toBeInTheDocument()
    expect(within(fiche).queryByText("Non meublé")).not.toBeInTheDocument()
  })

  test("ni meublé ni coffre : aucune pastille et pas de liste vide", async () => {
    serverDetail.mockResolvedValue(
      detail({
        isFurnished: false,
        storage: { type: "none", capacity: null },
      })
    )
    stubNetwork()

    const { container } = render(
      await Page({
        params: Promise.resolve({ id: ID }),
        searchParams: Promise.resolve({}),
      }),
      {
        wrapper: ({ children }) => (
          <QueryClientProvider
            client={
              new QueryClient({
                defaultOptions: {
                  queries: { retry: false, staleTime: 60 * 1000 },
                },
              })
            }
          >
            {children}
          </QueryClientProvider>
        ),
      }
    )

    expect(container.querySelector("[data-catalog-attributes]")).toBeNull()
    // « Pas de coffre » reste dit par le résumé, une seule fois.
    expect(screen.getAllByText("Pas de coffre")).toHaveLength(1)
  })

  test("un coffre « sur demande » s'écrit ainsi dans le résumé", async () => {
    serverDetail.mockResolvedValue(
      detail({ storage: { type: "onRequest", capacity: null } })
    )
    stubNetwork()

    await renderPage()

    expect(
      within(screen.getByRole("region", { name: "Résumé du bien" })).getByText(
        "Sur demande"
      )
    ).toBeInTheDocument()
  })

  test("la carte de la localisation est interactive et centrée sur le repère, pas sur la vue enregistrée", async () => {
    // Le repère est à (-1265.42, -812.77) ; l'agent avait enregistré un autre centre, qui le laissait au bord du cadre.
    serverDetail.mockResolvedValue(
      detail({
        mapView: {
          x: -1265.42,
          y: -812.77,
          center: [-1100, -600],
          zoom: 4,
        },
      })
    )
    stubNetwork()

    await renderPage()

    expect(gtaMap.props).toMatchObject({
      // Le repère seul : la carte se centre dessus, au zoom enregistré.
      positions: [[-1265.42, -812.77]],
      zoom: 4,
      // On la déplace et on zoome : glisser, boutons `+` / `−` / « Centrer », molette avec Ctrl ou ⌘ (seule, elle fait
      // défiler la page).
      wheelZoom: "modifier",
      controls: true,
    })
    expect(gtaMap.props?.interactive).not.toBe(false)
    // Jamais la vue enregistrée (`mapView.center`) : elle décentrerait le repère.
    expect(gtaMap.props).not.toHaveProperty("viewport")
    // Une carte qu'on manipule est une zone nommée, pas une image.
    expect(
      screen.getByRole("region", {
        name: "Emplacement du bien sur la carte de Los Santos",
      })
    ).toBeInTheDocument()
  })

  test("la description, du Markdown, est rendue mise en forme et sans HTML interprété", async () => {
    serverDetail.mockResolvedValue(
      detail({
        description:
          "## Le séjour\n\nUn **grand** séjour.\n\n- terrasse\n- garage\n\n<script>alert(1)</script>",
      })
    )
    stubNetwork()

    await renderPage()

    const section = document.querySelector(
      '[data-catalog-section="description"]'
    ) as HTMLElement
    expect(section).not.toBeNull()
    expect(
      within(section).getByRole("heading", { name: "Le séjour" })
    ).toBeInTheDocument()
    expect(section.querySelector("strong")).toHaveTextContent("grand")
    expect(within(section).getAllByRole("listitem")).toHaveLength(2)
    // Le HTML brut d'un texte saisi n'est jamais interprété : il s'affiche comme du texte.
    expect(section.querySelector("script")).toBeNull()
    expect(section).toHaveTextContent("<script>alert(1)</script>")
  })

  test("sans repère ni description : ni section Localisation ni section Description", async () => {
    serverDetail.mockResolvedValue(detail({ mapView: null, description: null }))
    stubNetwork()

    await renderPage()

    expect(
      screen.queryByRole("heading", { name: "Le quartier" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("region", { name: /carte/ })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("heading", { name: "À propos du bien" })
    ).not.toBeInTheDocument()
  })

  test("sans bien similaire : la section « Biens similaires » est masquée", async () => {
    serverDetail.mockResolvedValue(detail())
    serverSimilar.mockResolvedValue([])
    stubNetwork()

    await renderPage()

    expect(
      screen.queryByRole("region", { name: "Biens similaires" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("heading", { name: /biens similaires/i })
    ).not.toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument()
  })

  // jsdom n'applique pas le CSS : on contrôle les classes qui font le carousel (mobile) et la grille (dès `sm`).
  test("jusqu'à sm : un carousel aimanté de 3 cartes swipable ; dès sm : la grille de 4", async () => {
    serverDetail.mockResolvedValue(detail())
    stubNetwork()

    await renderPage()

    const section = screen.getByRole("region", { name: "Biens similaires" })
    const list = within(section).getByRole("list")
    // Mobile : la rangée défile au doigt (`overflow-x-auto`) et s'aimante sur chaque carte ; elle sort des marges de la page.
    expect(list).toHaveClass(
      "flex",
      "snap-x",
      "snap-mandatory",
      "overflow-x-auto",
      "-mx-4",
      "px-4",
      // L'écart des cartes du catalogue sur mobile (`CARD_GRID`).
      "gap-3"
    )
    // Dès `sm` : la grille, sans défilement ni aimantation.
    expect(list).toHaveClass(
      "sm:grid",
      "sm:snap-none",
      "sm:overflow-visible",
      "sm:grid-cols-2",
      "lg:grid-cols-3",
      "xl:grid-cols-4"
    )

    // Quatre cartes dans le HTML (un seul jeu, pas une version mobile et une version bureau), chacune une diapositive.
    const items = within(list).getAllByRole("listitem")
    expect(items).toHaveLength(4)
    for (const item of items) {
      // Deux cartes dans la largeur (la moitié, moins la moitié de l'écart de 12 px), comme le catalogue.
      expect(item).toHaveClass(
        "snap-start",
        "shrink-0",
        "w-[calc((100%-0.75rem)/2)]",
        "sm:w-auto"
      )
      // Le gabarit des cartes du catalogue : le rapport 313:400 du grand écran, pas une hauteur fixe de 400 px (dès `xl`,
      // la hauteur fixe reprend).
      const card = within(item).getByRole("article")
      expect(card).toHaveClass(...CARD_FRAME.split(" "))
      expect(card).not.toHaveClass("h-100")
    }
    // Le carousel mobile a 3 cartes : la quatrième n'existe que dans la grille.
    for (const item of items.slice(0, 3)) {
      expect(item).not.toHaveClass("max-sm:hidden")
    }
    expect(items[3]).toHaveClass("max-sm:hidden")
  })

  test("avec 3 biens similaires ou moins : aucune carte n'est masquée sur mobile", async () => {
    serverDetail.mockResolvedValue(detail())
    serverSimilar.mockResolvedValue(similar(3))
    stubNetwork()

    await renderPage()

    const section = screen.getByRole("region", { name: "Biens similaires" })
    const items = within(section).getAllByRole("listitem")
    expect(items).toHaveLength(3)
    for (const item of items) expect(item).not.toHaveClass("max-sm:hidden")
  })

  test("moins de quatre biens similaires : tous sont montrés, la section reste", async () => {
    serverDetail.mockResolvedValue(detail())
    serverSimilar.mockResolvedValue(similar(2))
    stubNetwork()

    await renderPage()

    const section = screen.getByRole("region", { name: "Biens similaires" })
    expect(within(section).getAllByRole("heading", { level: 3 })).toHaveLength(
      2
    )
  })

  test("le bien courant ne figure jamais dans ses biens similaires, même si la liste le contient", async () => {
    serverDetail.mockResolvedValue(detail())
    // Une liste inattendue : le bien courant en tête, un doublon ; la section écarte les deux et reste à quatre.
    const [first, second, third, fourth, fifth] = similar(5)
    serverSimilar.mockResolvedValue([
      { ...first!, id: ID, name: "Villa Vespucci Beach" },
      second!,
      second!,
      third!,
      fourth!,
      fifth!,
    ])
    stubNetwork()

    await renderPage()

    const section = screen.getByRole("region", { name: "Biens similaires" })
    const names = within(section)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent)
    expect(names).toEqual([
      "Bien similaire 2",
      "Bien similaire 3",
      "Bien similaire 4",
      "Bien similaire 5",
    ])
  })

  test("un bien dont les seuls similaires sont lui-même : la section est masquée", async () => {
    serverDetail.mockResolvedValue(detail())
    serverSimilar.mockResolvedValue([{ ...similar(1)[0]!, id: ID }])
    stubNetwork()

    await renderPage()

    expect(
      screen.queryByRole("region", { name: "Biens similaires" })
    ).not.toBeInTheDocument()
  })

  test("la lecture des biens similaires échoue : la fiche s'affiche, sans la section", async () => {
    serverDetail.mockResolvedValue(detail())
    serverSimilar.mockRejectedValue(new Error("connexion perdue"))
    stubNetwork()

    await renderPage()

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Villa Vespucci Beach"
    )
    expect(
      screen.queryByRole("region", { name: "Biens similaires" })
    ).not.toBeInTheDocument()
  })

  test("métadonnées : le nom du bien, sa description, son adresse de référence et sa couverture au partage", async () => {
    serverDetail.mockResolvedValue(detail())

    await generateMetadata({
      params: Promise.resolve({ id: ID }),
      searchParams: Promise.resolve({}),
    })

    expect(titleMetadata).toHaveBeenCalledWith({
      title: "Villa Vespucci Beach · GTA RP Flashback WL",
      description:
        "Villa pieds dans l'eau — Grande terrasse face à l'océan. — Bien meublé à louer ou à vendre, coffre de 1 500 kg · Dynasty 8, serveur GTA RP Flashback WL.",
      canonical: `/properties/${ID}`,
      shareImage: {
        url: "/api/v1/media?key=photos%2Fproperties%2F1.jpg",
        alt: "Villa Vespucci Beach",
      },
    })
  })
})

describe("bien introuvable", () => {
  // Le service lève la même `NotFound` dans ces quatre cas : la page ne peut pas les distinguer, et ne le fait pas.
  test.each([
    ["inexistant", ID],
    ["supprimé", ID],
    ["hors ligne", ID],
    ["à l'id mal formé", "pas-un-uuid"],
  ])(
    "un bien %s : `notFound()`, et un titre générique sans rien du bien",
    async (_label, id) => {
      serverDetail.mockRejectedValue(new NotFound("Bien introuvable."))

      await expect(
        Page({
          params: Promise.resolve({ id }),
          searchParams: Promise.resolve({}),
        })
      ).rejects.toThrow(NOT_FOUND_ERROR)

      await generateMetadata({
        params: Promise.resolve({ id }),
        searchParams: Promise.resolve({}),
      })
      expect(titleMetadata).toHaveBeenCalledWith({
        title: "Fiche du bien",
        description: "La fiche détaillée d'un bien de l'agence",
      })
    }
  )

  test("une panne n'est pas une page introuvable : l'erreur remonte", async () => {
    serverDetail.mockRejectedValue(new Error("connexion perdue"))

    await expect(
      Page({
        params: Promise.resolve({ id: ID }),
        searchParams: Promise.resolve({}),
      })
    ).rejects.toThrow("connexion perdue")
  })

  test("la relecture répond 404 (bien retiré pendant la visite) : la page « introuvable », pas « Réessayer »", async () => {
    serverDetail.mockResolvedValue(detail())
    stubNetwork(() =>
      Response.json({ message: "Bien introuvable." }, { status: 404 })
    )
    const queryClient = await renderPage()
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Villa Vespucci Beach"
    )

    await act(() =>
      queryClient.invalidateQueries({ queryKey: CATALOG_PROPERTY.detail(ID) })
    )

    expect(
      await screen.findByRole("heading", { level: 1, name: "Bien introuvable" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Retour au catalogue" })
    ).toHaveAttribute("href", "/properties")
    expect(screen.queryByText("Villa Vespucci Beach")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Réessayer" })
    ).not.toBeInTheDocument()
  })

  test("sans fiche préchargée, une panne (après ses essais) propose « Réessayer » ; un 404 ne se réessaie pas", async () => {
    // Le hook réessaie trois fois une panne, avec un délai croissant : le temps est avancé à la main.
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchMock = stubNetwork()
    renderWith(<PropertyPageClient propertyId={ID} />)

    await act(() => vi.advanceTimersByTimeAsync(30_000))

    expect(
      await screen.findByRole("button", { name: "Réessayer" })
    ).toBeInTheDocument()
    // Quatre lectures de la fiche (la première et trois essais) ; les biens similaires ont leur propre route.
    const detailCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).endsWith("/catalog")
    )
    expect(detailCalls).toHaveLength(4)
    vi.useRealTimers()
  })
})

describe("galerie", () => {
  test("chaque photo est décrite par le nom du bien et son rang", async () => {
    serverDetail.mockResolvedValue(detail())
    stubNetwork()

    await renderPage()

    const gallery = screen.getByRole("region", { name: "Photos du bien" })
    // La photo principale, puis les trois vignettes.
    expect(
      [...gallery.querySelectorAll("img")].map((img) => img.getAttribute("alt"))
    ).toEqual([
      "Villa Vespucci Beach, photo 1 sur 3",
      "Villa Vespucci Beach, photo 1 sur 3",
      "Villa Vespucci Beach, photo 2 sur 3",
      "Villa Vespucci Beach, photo 3 sur 3",
    ])
  })

  test("une seule photo : la photo principale, sans rail de vignettes", async () => {
    serverDetail.mockResolvedValue(detail({ photos: photos(1) }))
    stubNetwork()

    await renderPage()

    expect(
      screen.getByRole("button", { name: "Agrandir la photo 1 sur 1" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("list", { name: "Choisir une photo" })
    ).not.toBeInTheDocument()
  })

  test("sept photos : cinq vignettes, « +3 » sur la cinquième, qui ouvre la visionneuse", async () => {
    serverDetail.mockResolvedValue(detail({ photos: photos(7) }))
    stubNetwork()

    await renderPage()

    const rail = screen.getByRole("list", { name: "Choisir une photo" })
    expect(within(rail).getAllByRole("button")).toHaveLength(5)
    const more = within(rail).getByRole("button", { name: "Voir les 7 photos" })
    expect(more).toHaveTextContent("+3")

    fireEvent.click(more)

    expect(
      await screen.findByRole("dialog", { name: "Visionneuse" })
    ).toHaveTextContent("5 / 7")
  })

  test("une vignette affiche sa photo en grand ; la photo principale ouvre la visionneuse sur elle", async () => {
    serverDetail.mockResolvedValue(detail({ photos: photos(3) }))
    stubNetwork()

    await renderPage()

    const second = screen.getByRole("button", {
      name: "Afficher la photo 2 sur 3",
    })
    expect(second).toHaveAttribute("aria-pressed", "false")
    fireEvent.click(second)
    expect(second).toHaveAttribute("aria-pressed", "true")

    fireEvent.click(
      screen.getByRole("button", { name: "Agrandir la photo 2 sur 3" })
    )

    expect(
      await screen.findByRole("dialog", { name: "Visionneuse" })
    ).toHaveTextContent("2 / 3")
  })

  test.each([
    [1, { shown: 0, hidden: 0 }],
    [2, { shown: 2, hidden: 0 }],
    [5, { shown: 5, hidden: 0 }],
    [6, { shown: 5, hidden: 2 }],
    [12, { shown: 5, hidden: 8 }],
  ])("le rail de %i photo(s) : %o", (total, rail) => {
    expect(toPhotoRail(total)).toEqual(rail)
  })
})
