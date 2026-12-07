import {
  QueryClient,
  QueryClientProvider,
  type QueryClient as QueryClientType,
} from "@tanstack/react-query"
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import type {
  CatalogProperty,
  CatalogPropertyCollection,
} from "@/features/properties/dto/schema"
import { PropertiesServicesImpl } from "@/features/properties/services"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { getQueryClient } from "@/lib/query-client"

import { PropertiesPageClient } from "../components/properties-page-client"
import Page, { generateMetadata } from "../page"

// Les services tirent l'accès à la base : seul le préchargement de `page.tsx` les appelle, on les remplace. Le navigateur,
// lui, passe par les routes (`fetch`, remplacé par `stubRoutes`) : la voie réseau et la validation de la réponse sont
// celles de la vraie page.
vi.mock("@/features/properties/services", () => ({
  PropertiesServicesImpl: { catalogCollections: vi.fn() },
}))
vi.mock("@/features/property-types/services", () => ({
  PropertyTypesServicesImpl: { visible: vi.fn() },
}))
vi.mock("@/features/property-categories/services", () => ({
  PropertyCategoriesServicesImpl: { visible: vi.fn() },
}))

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT ${path}`)
  }),
}))

// `page.tsx` exporte aussi ses métadonnées, dont le helper lit l'environnement validé (absent des tests).
vi.mock("@/lib/page-metadata", () => ({ generateTitleMetadata: vi.fn() }))

const serverCatalog = vi.mocked(PropertiesServicesImpl.catalogCollections)
const serverTypes = vi.mocked(PropertyTypesServicesImpl.visible)
const serverCategories = vi.mocked(PropertyCategoriesServicesImpl.visible)

const TYPES = [
  { id: "type-villa", name: "Villa" },
  { id: "type-garage", name: "Garage" },
]
const CATEGORIES = [{ id: "cat-prestige", name: "Prestige" }]

// Le défilement infini s'appuie sur `IntersectionObserver` : un observateur que le test déclenche (`reachBottom`), comme
// si le pied de liste arrivait à l'écran.
type Callback = (entries: { isIntersecting: boolean }[]) => void
let observers: { callback: Callback; disconnected: boolean }[] = []

class FakeIntersectionObserver {
  private readonly entry: { callback: Callback; disconnected: boolean }
  constructor(callback: Callback) {
    this.entry = { callback, disconnected: false }
    observers.push(this.entry)
  }
  observe() {}
  unobserve() {}
  takeRecords() {
    return []
  }
  disconnect() {
    this.entry.disconnected = true
  }
}

const reachBottom = () =>
  act(() => {
    for (const observer of observers) {
      if (!observer.disconnected) observer.callback([{ isIntersecting: true }])
    }
  })

function property(id: string, overrides: Partial<CatalogProperty> = {}) {
  return {
    id,
    name: `Bien ${id}`,
    status: "available",
    coverUrl: `/api/v1/media?key=photos%2Fproperties%2F${id}.jpg`,
    ...overrides,
  } satisfies CatalogProperty
}

// Une page du catalogue, au format de la route.
function catalogPage(
  items: CatalogProperty[],
  {
    total = items.length,
    availableTotal = total,
    page = 1,
    pageSize = 12,
  }: {
    total?: number
    availableTotal?: number
    page?: number
    pageSize?: number
  } = {}
): CatalogPropertyCollection {
  return {
    items,
    total,
    availableTotal,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  }
}

// Les routes que le navigateur appelle. `catalog` reçoit les paramètres de chaque demande du catalogue.
function stubRoutes(
  catalog: (params: URLSearchParams) => Response | Promise<Response>
) {
  const fetchMock = vi.fn(async (input: string) => {
    const url = new URL(input, "http://localhost")
    if (url.pathname === "/api/v1/properties/catalog") {
      return catalog(url.searchParams)
    }
    if (url.pathname === "/api/v1/property-types/visible") {
      return Response.json(TYPES)
    }
    if (url.pathname === "/api/v1/property-categories/visible") {
      return Response.json(CATEGORIES)
    }
    return Response.json({ message: "Introuvable." }, { status: 404 })
  })
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

// Les demandes faites au catalogue, en objets.
const catalogCalls = (fetchMock: ReturnType<typeof stubRoutes>) =>
  fetchMock.mock.calls
    .map(([input]) => new URL(input, "http://localhost"))
    .filter((url) => url.pathname === "/api/v1/properties/catalog")
    .map((url) => Object.fromEntries(url.searchParams))

function renderPage({
  searchParams = "",
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
  children = <PropertiesPageClient />,
}: {
  searchParams?: string
  queryClient?: QueryClientType
  children?: React.ReactNode
} = {}) {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        {children}
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { onUrlUpdate }
}

// Les noms des cartes, dans l'ordre : chacun est un `h3` sous le titre (sr-only) des résultats.
const cardNames = () =>
  screen
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent)

const panel = () => screen.getByRole("search", { name: "Filtrer le catalogue" })
const searchField = () =>
  within(panel()).getByRole("searchbox", { name: "Rechercher une adresse" })
// Les listes sont dans le popover du bouton « Filtres » : il s'ouvre dans un portail, hors du panneau.
const filtersButton = () =>
  within(panel()).getByRole("button", { name: /^Filtres/ })
const popover = () =>
  screen.getByRole("dialog", { name: "Filtres du catalogue" })
const popoverButton = (name: string) =>
  within(popover()).getByRole("button", { name })
const combobox = (name: string) =>
  within(popover()).getByRole("combobox", { name })

// Les listes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

async function openFilters() {
  click(filtersButton())
  await screen.findByRole("dialog", { name: "Filtres du catalogue" })
}

const waitForPopoverClosed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())

async function choose(name: string, option: string) {
  click(combobox(name))
  click(await screen.findByRole("option", { name: option }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

beforeEach(() => {
  observers = []
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
  serverTypes.mockResolvedValue(TYPES)
  serverCategories.mockResolvedValue(CATEGORIES)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  serverCatalog.mockReset()
})

describe("rendu", () => {
  test("l'en-tête, le compteur, le panneau et une carte par bien, sans prix", async () => {
    stubRoutes(() =>
      Response.json(
        catalogPage([property("a"), property("b", { status: "unavailable" })], {
          total: 41,
          availableTotal: 28,
        })
      )
    )
    renderPage()

    expect(
      screen.getByRole("heading", { level: 1, name: "Tous nos Biens" })
    ).toBeInTheDocument()
    await screen.findByText("Bien a")
    expect(cardNames()).toEqual(["Bien a", "Bien b"])
    expect(screen.getByText("41")).toBeInTheDocument()
    expect(screen.getByText("biens")).toBeInTheDocument()
    expect(screen.getByText("dont 28 disponibles")).toBeInTheDocument()

    // Chaque carte mène à la fiche du bien ; l'indisponible a sa pastille rouge et sa photo en noir et blanc.
    expect(
      screen.getByRole("link", { name: "Voir la fiche de Bien a" })
    ).toHaveAttribute("href", "/properties/a")
    const unavailable = screen.getByText("Bien b").closest("article")!
    expect(within(unavailable).getByText("Indisponible")).toBeInTheDocument()
    expect(unavailable.querySelector("img")).toHaveClass("grayscale")
    // Aucun prix sur les cartes.
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument()

    // La barre : la recherche et le bouton « Filtres », sans aucune liste ni « Valider ».
    expect(searchField()).toHaveValue("")
    expect(filtersButton()).toHaveAccessibleName("Filtres")
    expect(within(panel()).queryByRole("combobox")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Valider" })
    ).not.toBeInTheDocument()

    // Le popover : les trois listes de la Galerie, plus le tri, « Réinitialiser » (éteint : rien à remettre) et « Appliquer ».
    await openFilters()
    expect(combobox("Type de bien")).toHaveTextContent("Tous les types")
    expect(combobox("Catégorie")).toHaveTextContent("Toutes les catégories")
    expect(combobox("Disponibilité")).toHaveTextContent("Toutes disponibilités")
    expect(combobox("Trier par")).toHaveTextContent("Plus récents")
    expect(popoverButton("Réinitialiser")).toBeDisabled()
    expect(popoverButton("Appliquer")).toBeEnabled()
  })

  test("sans filtre, la première demande ne porte que la taille de page", async () => {
    const fetchMock = stubRoutes(() =>
      Response.json(catalogPage([property("a")]))
    )
    renderPage()
    await screen.findByText("Bien a")

    expect(catalogCalls(fetchMock)).toEqual([{ pageSize: "12", page: "1" }])
  })

  test("le compteur s'accorde : un seul bien, aucun disponible", async () => {
    stubRoutes(() =>
      Response.json(
        catalogPage([property("a", { status: "unavailable" })], {
          availableTotal: 0,
        })
      )
    )
    renderPage()
    await screen.findByText("Bien a")

    expect(screen.getByText("bien")).toBeInTheDocument()
    expect(screen.getByText("aucun disponible")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent(
      "Le seul bien est affiché"
    )
  })
})

describe("filtres dans l'URL", () => {
  test("à l'ouverture, la page lit les filtres que la Galerie de l'accueil pose dans l'URL", async () => {
    const fetchMock = stubRoutes(() =>
      Response.json(catalogPage([property("a")]))
    )
    renderPage({
      searchParams:
        "?search=villa&typeId=type-garage&categoryId=cat-prestige&isAvailable=false&orderBy=name&orderDirection=asc",
    })
    await screen.findByText("Bien a")

    expect(catalogCalls(fetchMock)).toEqual([
      {
        pageSize: "12",
        search: "villa",
        typeId: "type-garage",
        categoryId: "cat-prestige",
        isAvailable: "false",
        orderBy: "name",
        orderDirection: "asc",
        page: "1",
      },
    ])
    expect(searchField()).toHaveValue("villa")
    // Les quatre listes qui ne sont pas à leur défaut : le nombre du bouton.
    expect(filtersButton()).toHaveAccessibleName("Filtres, 4 actifs")
    await openFilters()
    await waitFor(() =>
      expect(combobox("Type de bien")).toHaveTextContent("Garage")
    )
    expect(combobox("Catégorie")).toHaveTextContent("Prestige")
    expect(combobox("Disponibilité")).toHaveTextContent("Indisponible")
    expect(combobox("Trier par")).toHaveTextContent("Nom, de A à Z")
  })

  test("une valeur illisible de l'URL est ignorée : tri par prix, disponibilité inconnue", async () => {
    const fetchMock = stubRoutes(() =>
      Response.json(catalogPage([property("a")]))
    )
    renderPage({ searchParams: "?orderBy=salePrice&isAvailable=peut-etre" })
    await screen.findByText("Bien a")

    expect(catalogCalls(fetchMock)).toEqual([{ pageSize: "12", page: "1" }])
    expect(filtersButton()).toHaveAccessibleName("Filtres")
    await openFilters()
    expect(combobox("Trier par")).toHaveTextContent("Plus récents")
  })

  test("les filtres s'appliquent à « Appliquer », pas à la frappe ; le tri par défaut ne s'écrit pas", async () => {
    const fetchMock = stubRoutes((params) =>
      Response.json(
        catalogPage(
          params.get("search") === "villa"
            ? [property("villa", { name: "Villa Aurore" })]
            : [property("a")]
        )
      )
    )
    const { onUrlUpdate } = renderPage()
    await screen.findByText("Bien a")

    fireEvent.change(searchField(), { target: { value: "  villa " } })
    await openFilters()
    await choose("Disponibilité", "Disponible")
    await choose("Trier par", "Nom, de Z à A")
    // Rien n'est parti pendant la saisie.
    expect(catalogCalls(fetchMock)).toHaveLength(1)
    expect(onUrlUpdate).not.toHaveBeenCalled()

    fireEvent.click(popoverButton("Appliquer"))

    expect(await screen.findByText("Villa Aurore")).toBeInTheDocument()
    expect(onUrlUpdate).toHaveBeenLastCalledWith(
      "?search=villa&isAvailable=true&orderBy=name&orderDirection=desc"
    )
    expect(catalogCalls(fetchMock).at(-1)).toEqual({
      pageSize: "12",
      search: "villa",
      isAvailable: "true",
      orderBy: "name",
      orderDirection: "desc",
      page: "1",
    })
    // Le brouillon suit l'URL appliquée ; le popover s'est refermé, le bouton compte les deux listes posées.
    expect(searchField()).toHaveValue("villa")
    await waitForPopoverClosed()
    expect(filtersButton()).toHaveAccessibleName("Filtres, 2 actifs")
  })

  test("Entrée dans la recherche applique la recherche", async () => {
    const fetchMock = stubRoutes(() =>
      Response.json(catalogPage([property("a")]))
    )
    const { onUrlUpdate } = renderPage()
    await screen.findByText("Bien a")

    fireEvent.change(searchField(), { target: { value: "vespucci" } })
    fireEvent.submit(panel())

    await waitFor(() =>
      expect(onUrlUpdate).toHaveBeenLastCalledWith("?search=vespucci")
    )
    await waitFor(() =>
      expect(catalogCalls(fetchMock).at(-1)).toMatchObject({
        search: "vespucci",
      })
    )
  })

  test("« Réinitialiser » remet les listes à leur défaut dans le brouillon, la recherche reste ; rien ne part avant « Appliquer »", async () => {
    const fetchMock = stubRoutes(() =>
      Response.json(catalogPage([property("a")]))
    )
    const { onUrlUpdate } = renderPage({
      searchParams:
        "?search=villa&typeId=type-garage&isAvailable=false&orderBy=name&orderDirection=asc",
    })
    await screen.findByText("Bien a")
    await openFilters()
    await waitFor(() =>
      expect(combobox("Type de bien")).toHaveTextContent("Garage")
    )

    fireEvent.click(popoverButton("Réinitialiser"))

    expect(combobox("Type de bien")).toHaveTextContent("Tous les types")
    expect(combobox("Disponibilité")).toHaveTextContent("Toutes disponibilités")
    expect(combobox("Trier par")).toHaveTextContent("Plus récents")
    expect(popoverButton("Réinitialiser")).toBeDisabled()
    expect(searchField()).toHaveValue("villa")
    expect(onUrlUpdate).not.toHaveBeenCalled()
    expect(catalogCalls(fetchMock)).toHaveLength(1)

    fireEvent.click(popoverButton("Appliquer"))

    await waitFor(() =>
      expect(onUrlUpdate).toHaveBeenLastCalledWith("?search=villa")
    )
    await waitFor(() =>
      expect(catalogCalls(fetchMock).at(-1)).toEqual({
        pageSize: "12",
        search: "villa",
        page: "1",
      })
    )
    await waitForPopoverClosed()
    expect(filtersButton()).toHaveAccessibleName("Filtres")
  })

  test("refermer le popover sans appliquer abandonne les choix des listes ; la recherche saisie reste", async () => {
    const fetchMock = stubRoutes(() =>
      Response.json(catalogPage([property("a")]))
    )
    const { onUrlUpdate } = renderPage()
    await screen.findByText("Bien a")

    fireEvent.change(searchField(), { target: { value: "villa" } })
    await openFilters()
    await choose("Disponibilité", "Disponible")
    // Le bouton « Filtres » rebascule le popover : il se referme sans « Appliquer ».
    click(filtersButton())
    await waitForPopoverClosed()

    expect(onUrlUpdate).not.toHaveBeenCalled()
    expect(catalogCalls(fetchMock)).toHaveLength(1)
    expect(searchField()).toHaveValue("villa")
    expect(filtersButton()).toHaveAccessibleName("Filtres")

    // Il rouvre sur ce qui est appliqué.
    await openFilters()
    expect(combobox("Disponibilité")).toHaveTextContent("Toutes disponibilités")
  })
})

describe("défilement infini", () => {
  test("le pied de liste demande la page suivante à l'arrivée en bas, puis dit que tout est affiché", async () => {
    const first = Array.from({ length: 12 }, (_, index) =>
      property(`p${index + 1}`)
    )
    const fetchMock = stubRoutes((params) =>
      Response.json(
        params.get("page") === "2"
          ? catalogPage([property("p13")], { total: 13, page: 2 })
          : catalogPage(first, { total: 13 })
      )
    )
    renderPage()
    await screen.findByText("Bien p1")

    expect(screen.getByRole("status")).toHaveTextContent(
      "12 biens affichés sur 13"
    )
    await reachBottom()

    expect(await screen.findByText("Bien p13")).toBeInTheDocument()
    expect(cardNames()).toHaveLength(13)
    expect(catalogCalls(fetchMock).map((call) => call.page)).toEqual(["1", "2"])
    expect(screen.getByRole("status")).toHaveTextContent(
      "Les 13 biens sont affichés"
    )

    // Plus rien à charger : l'arrivée en bas ne demande plus rien.
    await reachBottom()
    expect(catalogCalls(fetchMock)).toHaveLength(2)
  })

  test("pendant la page suivante, une rangée de squelettes ; un échec garde les cartes et propose de réessayer", async () => {
    const first = Array.from({ length: 12 }, (_, index) =>
      property(`p${index + 1}`)
    )
    let failNext = true
    let release: () => void = () => {}
    stubRoutes(async (params) => {
      if (params.get("page") !== "2")
        return Response.json(catalogPage(first, { total: 13 }))
      await new Promise<void>((resolve) => (release = resolve))
      if (failNext) {
        failNext = false
        return Response.json({ message: "Panne." }, { status: 500 })
      }
      return Response.json(
        catalogPage([property("p13")], { total: 13, page: 2 })
      )
    })
    renderPage()
    await screen.findByText("Bien p1")

    await reachBottom()
    await waitFor(() =>
      expect(
        document.querySelector("[data-catalog-loading]")
      ).toBeInTheDocument()
    )
    expect(screen.getByRole("status")).toHaveTextContent(
      "Chargement des biens suivants…"
    )
    await act(async () => release())

    expect(
      await screen.findByText("Impossible de charger la suite.")
    ).toBeInTheDocument()
    expect(cardNames()).toHaveLength(12)
    expect(
      document.querySelector("[data-catalog-loading]")
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }))
    await waitFor(() => expect(release).toBeDefined())
    await act(async () => release())
    expect(await screen.findByText("Bien p13")).toBeInTheDocument()
  })
})

describe("états", () => {
  test("catalogue vide, sans filtre : « Le catalogue se prépare »", async () => {
    stubRoutes(() => Response.json(catalogPage([])))
    renderPage()

    expect(
      await screen.findByText("Le catalogue se prépare")
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Effacer les filtres" })
    ).not.toBeInTheDocument()
  })

  test("aucun résultat avec des filtres : « Effacer les filtres » vide l'URL et le panneau", async () => {
    const fetchMock = stubRoutes((params) =>
      Response.json(
        params.has("search") ? catalogPage([]) : catalogPage([property("a")])
      )
    )
    const { onUrlUpdate } = renderPage({
      searchParams: "?search=introuvable&orderBy=name",
    })

    expect(
      await screen.findByText("Aucun bien ne correspond")
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Effacer les filtres" }))

    expect(await screen.findByText("Bien a")).toBeInTheDocument()
    expect(onUrlUpdate).toHaveBeenLastCalledWith("")
    expect(catalogCalls(fetchMock).at(-1)).toEqual({
      pageSize: "12",
      page: "1",
    })
    expect(searchField()).toHaveValue("")
    expect(filtersButton()).toHaveAccessibleName("Filtres")
    await openFilters()
    expect(combobox("Trier par")).toHaveTextContent("Plus récents")
  })

  test("erreur au premier chargement : le message et « Réessayer »", async () => {
    let fail = true
    stubRoutes(() =>
      fail
        ? Response.json({ message: "Panne." }, { status: 500 })
        : Response.json(catalogPage([property("a")]))
    )
    renderPage()

    expect(
      await screen.findByText("Impossible de charger les données.")
    ).toBeInTheDocument()
    fail = false
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }))

    expect(await screen.findByText("Bien a")).toBeInTheDocument()
  })
})

describe("pages numérotées (liens pour les moteurs de recherche)", () => {
  const pageLinks = () =>
    within(
      screen.getByRole("navigation", { name: "Pages du catalogue" })
    ).getAllByRole("link")

  const serverRender = (searchParams: Record<string, string>) =>
    Page({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(searchParams),
    })

  test("sous la liste, un vrai lien par page, la page de départ marquée", async () => {
    stubRoutes(() => Response.json(catalogPage([property("a")], { total: 30 })))
    renderPage()

    await screen.findByText("Bien a")

    expect(pageLinks().map((link) => link.getAttribute("href"))).toEqual([
      "/properties",
      "/properties?page=2",
      "/properties?page=3",
    ])
    expect(pageLinks()[0]).toHaveAttribute("aria-current", "page")
  })

  test("`?page=2` part de la deuxième page et le pied de liste dit quels biens sont là", async () => {
    const fetchMock = stubRoutes(() =>
      Response.json(
        catalogPage([property("m"), property("n")], { total: 30, page: 2 })
      )
    )
    renderPage({ searchParams: "?page=2" })

    await screen.findByText("Bien m")

    expect(catalogCalls(fetchMock)).toEqual([{ pageSize: "12", page: "2" }])
    expect(screen.getByText("Biens 13 à 14 sur 30")).toBeInTheDocument()
    expect(pageLinks()[1]).toHaveAttribute("aria-current", "page")
  })

  test("une liste filtrée ou d'une seule page n'a pas de liens de pages", async () => {
    stubRoutes(() => Response.json(catalogPage([property("a")], { total: 30 })))
    renderPage({ searchParams: "?search=bien" })

    await screen.findByText("Bien a")

    expect(
      screen.queryByRole("navigation", { name: "Pages du catalogue" })
    ).not.toBeInTheDocument()
  })

  test("appliquer des filtres repart de la première page", async () => {
    stubRoutes(() =>
      Response.json(catalogPage([property("a")], { total: 30, page: 2 }))
    )
    const { onUrlUpdate } = renderPage({ searchParams: "?page=2" })
    await screen.findByText("Bien a")

    fireEvent.change(searchField(), { target: { value: "villa" } })
    fireEvent.submit(panel())

    await waitFor(() =>
      expect(onUrlUpdate).toHaveBeenLastCalledWith("?search=villa")
    )
  })

  test("le serveur précharge la page demandée", async () => {
    getQueryClient().clear()
    serverCatalog.mockResolvedValue(
      catalogPage([property("y")], { total: 30, page: 3 })
    )

    await serverRender({ page: "3" })

    expect(serverCatalog).toHaveBeenCalledWith({ pageSize: 12, page: 3 })
  })

  test.each([
    [{ page: "9" }, 30, "/properties?page=3"],
    [{ page: "9", search: "rien" }, 0, "/properties?search=rien"],
  ])(
    "au-delà de la dernière page (%o), retour à la dernière qui existe",
    async (searchParams, total, path) => {
      getQueryClient().clear()
      serverCatalog.mockResolvedValue(catalogPage([], { total, page: 9 }))

      await expect(serverRender(searchParams)).rejects.toThrow(
        `REDIRECT ${path}`
      )
    }
  )

  test.each([
    [{}, "Biens à louer et à vendre · GTA RP Flashback WL", "/properties"],
    [
      { page: "2" },
      "Biens à louer et à vendre · GTA RP Flashback WL · page 2",
      "/properties?page=2",
    ],
    [
      { page: "2", search: "villa" },
      "Biens à louer et à vendre · GTA RP Flashback WL",
      "/properties",
    ],
  ])(
    "métadonnées de %o : titre et adresse de référence",
    async (searchParams, title, canonical) => {
      await generateMetadata({
        params: Promise.resolve({}),
        searchParams: Promise.resolve(searchParams),
      })

      expect(generateTitleMetadata).toHaveBeenLastCalledWith(
        expect.objectContaining({ title, canonical })
      )
    }
  )
})

describe("préchargement serveur (`page.tsx`)", () => {
  test("la page lit l'URL, précharge la première page par le service public : aucun appel au réseau ni squelette au premier rendu", async () => {
    getQueryClient().clear()
    serverCatalog.mockResolvedValue(
      catalogPage([property("a", { name: "Villa Aurore" })], {
        total: 7,
        availableTotal: 5,
      })
    )
    const fetchMock = stubRoutes(() => Response.json(catalogPage([])))
    const searchParams = {
      search: "villa",
      isAvailable: "true",
      orderBy: "name",
      orderDirection: "asc",
    }

    const element = await Page({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(searchParams),
    })

    expect(serverCatalog).toHaveBeenCalledWith({
      pageSize: 12,
      search: "villa",
      isAvailable: true,
      orderBy: "name",
      orderDirection: "asc",
      page: 1,
    })
    expect(serverTypes).toHaveBeenCalledTimes(1)
    expect(serverCategories).toHaveBeenCalledTimes(1)

    renderPage({
      searchParams: `?${new URLSearchParams(searchParams)}`,
      // Les réglages du client de l'app (`lib/query-client.ts`) : une donnée préchargée reste fraîche une minute, elle
      // n'est pas relue à l'hydratation.
      queryClient: new QueryClient({
        defaultOptions: { queries: { retry: false, staleTime: 60 * 1000 } },
      }),
      children: element,
    })

    // Les cartes et le compteur sont là dès le premier rendu, sans requête au catalogue.
    expect(screen.getByText("Villa Aurore")).toBeInTheDocument()
    expect(screen.getByText("7")).toBeInTheDocument()
    expect(screen.getByText("dont 5 disponibles")).toBeInTheDocument()
    expect(document.querySelector("[data-catalog-loading]")).toBeNull()
    expect(catalogCalls(fetchMock)).toEqual([])
  })
})
