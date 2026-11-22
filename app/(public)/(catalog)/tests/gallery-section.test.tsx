import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { isValidElement } from "react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { CATALOG_SECTIONS } from "@/constants/catalog"
import {
  GallerySchema,
  type Gallery,
  type GalleryCategory,
  type GalleryProperty,
} from "@/features/gallery/dto/schema"
import { GalleryServicesImpl } from "@/features/gallery/services"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { getQueryClient } from "@/lib/query-client"

import { GalleryContent } from "../components/gallery/gallery-content"
import { GallerySection } from "../components/gallery/gallery-section"
import { GalleryMock } from "../mocks/gallery.mock"
import { fetchGalleryApi } from "../services/gallery.api"
import {
  EMPTY_GALLERY_FILTERS,
  toPropertiesUrl,
} from "../services/gallery.utils"
import { fetchVisiblePropertyCategoriesApi } from "../services/property-categories.api"
import { fetchVisiblePropertyTypesApi } from "../services/property-types.api"

// Ces tests jugent la mise en page sur les données fictives de `mocks/gallery.mock.ts` (le drapeau est posé avant les
// imports) ; le chemin **réel**, la base par le service côté serveur et la route côté navigateur, est dans
// `gallery-section-database.test.tsx`.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_USE_GALLERY_MOCK = "true"
})

// Le service tire l'accès à la base (et la validation de l'environnement) : il n'est ici jamais appelé, la section lit le mock.
vi.mock("@/features/gallery/services", () => ({
  GalleryServicesImpl: { collections: vi.fn() },
}))

// La barre de filtres mène à `/properties` : on regarde l'adresse qu'elle demande, sans naviguer.
const push = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }))

// Les types de biens viennent de la base : côté navigateur par la route, côté serveur par le service. Ni l'un ni
// l'autre n'est joignable ici, on les remplace par des lectures que chaque test règle.
vi.mock("../services/property-types.api", () => ({
  fetchVisiblePropertyTypesApi: vi.fn(),
}))
vi.mock("@/features/property-types/services", () => ({
  PropertyTypesServicesImpl: { visible: vi.fn() },
}))
// Même chose pour les catégories de biens visibles.
vi.mock("../services/property-categories.api", () => ({
  fetchVisiblePropertyCategoriesApi: vi.fn(),
}))
vi.mock("@/features/property-categories/services", () => ({
  PropertyCategoriesServicesImpl: { visible: vi.fn() },
}))

const TYPES = [
  { id: "type-appartement", name: "Appartement" },
  { id: "type-garage", name: "Garage" },
  { id: "type-prestige-sud", name: "Prestige Sud" },
]

const CATEGORIES = [
  { id: "cat-bureau", name: "Bureau" },
  { id: "cat-prestige", name: "Prestige" },
]

const types = vi.mocked(fetchVisiblePropertyTypesApi)
const serverTypes = vi.mocked(PropertyTypesServicesImpl.visible)
const categoriesRead = vi.mocked(fetchVisiblePropertyCategoriesApi)
const serverCategories = vi.mocked(PropertyCategoriesServicesImpl.visible)

beforeEach(() => {
  push.mockClear()
  types.mockResolvedValue(TYPES)
  serverTypes.mockResolvedValue(TYPES)
  categoriesRead.mockResolvedValue(CATEGORIES)
  serverCategories.mockResolvedValue(CATEGORIES)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function renderSection() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <GalleryContent />
    </QueryClientProvider>
  )
}

function property(overrides: Partial<GalleryProperty> = {}): GalleryProperty {
  return {
    id: "bien",
    name: "Bien",
    status: "available",
    coverUrl: null,
    ...overrides,
  }
}

function category(overrides: Partial<GalleryCategory> = {}): GalleryCategory {
  return {
    id: "categorie",
    name: "Catégorie",
    availableCount: 3,
    properties: [property()],
    ...overrides,
  }
}

function mockCollections(gallery: Gallery) {
  vi.spyOn(GalleryMock, "collections").mockResolvedValue(gallery)
}

// Les cartes de la galerie, dans l'ordre : le nom de chaque bien est un `h4`.
const cardNames = () =>
  screen
    .getAllByRole("heading", { level: 4 })
    .map((heading) => heading.textContent)

// Les filtres sont regroupés dans un menu : le bouton « Filtres » l'ouvre, et ses champs n'existent qu'ouvert.
const trigger = () => screen.getByRole("button", { name: /Filtres/ })
const search = () =>
  screen.getByRole("searchbox", { name: "Rechercher une adresse" })
const list = (name: string) => screen.getByRole("combobox", { name })
const submit = () => screen.getByRole("button", { name: "Valider" })

// Ouvre le menu et attend ses champs.
async function openFilters() {
  fireEvent.click(trigger())
  await screen.findByRole("searchbox", { name: "Rechercher une adresse" })
}

// Les listes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Ouvre une liste, choisit une option, puis attend que la liste soit refermée : une liste rouverte avant sa
// fermeture complète ignore le clic.
async function choose(name: string, option: string) {
  click(list(name))
  click(await screen.findByRole("option", { name: option }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

test("le mock respecte le contrat de la route : trois catégories de quatre biens, la forme du schéma", async () => {
  const gallery = GallerySchema.parse(await fetchGalleryApi())

  expect(gallery.map((item) => item.name)).toEqual([
    "Villas & Domaines",
    "Penthouses & Duplex",
    "Maisons de ville",
  ])
  expect(gallery.map((item) => item.availableCount)).toEqual([24, 12, 18])
  for (const item of gallery) expect(item.properties).toHaveLength(4)
})

test("les filtres posés deviennent les paramètres de la liste des biens, un filtre vide est omis", () => {
  expect(toPropertiesUrl(EMPTY_GALLERY_FILTERS)).toBe("/properties")
  // Que des espaces : pas de recherche.
  expect(toPropertiesUrl({ ...EMPTY_GALLERY_FILTERS, search: "   " })).toBe(
    "/properties"
  )
  expect(
    toPropertiesUrl({ ...EMPTY_GALLERY_FILTERS, isAvailable: "false" })
  ).toBe("/properties?isAvailable=false")
  expect(
    toPropertiesUrl({ ...EMPTY_GALLERY_FILTERS, categoryId: "cat-bureau" })
  ).toBe("/properties?categoryId=cat-bureau")
  expect(
    toPropertiesUrl({
      search: "  villa ",
      typeId: "type-garage",
      categoryId: "cat-prestige",
      isAvailable: "true",
    })
  ).toBe(
    "/properties?search=villa&typeId=type-garage&categoryId=cat-prestige&isAvailable=true"
  )
  // Les caractères réservés sont encodés.
  expect(
    toPropertiesUrl({ ...EMPTY_GALLERY_FILTERS, search: "rue & fils" })
  ).toBe("/properties?search=rue+%26+fils")
})

test("la section affiche son titre, puis chaque catégorie avec ses quatre biens dans l'ordre du back-office", async () => {
  renderSection()

  expect(
    await screen.findByRole("heading", {
      level: 2,
      name: "Explorer par Catégorie",
    })
  ).toBeInTheDocument()
  expect(
    (await screen.findAllByRole("heading", { level: 3 })).map(
      (heading) => heading.textContent
    )
  ).toEqual(["Villas & Domaines", "Penthouses & Duplex", "Maisons de ville"])
  expect(cardNames()).toEqual([
    "Villa Aurore",
    "Villa Céleste",
    "Domaine des Cyprès",
    "Villa Solaria",
    "Penthouse Belvédère",
    "Duplex Horizon",
    "Penthouse Odéon",
    "Loft Atelier Sud",
    "Maison Perrine",
    "Maison Bluv Est",
    "Hôtel Vasseur",
    "Maison des Remparts",
  ])
})

test("chaque catégorie montre son rang, son nombre de biens disponibles et un lien « Tout voir » vers le catalogue", async () => {
  renderSection()
  await screen.findByRole("heading", { level: 3, name: "Villas & Domaines" })

  expect(screen.getByText("24 biens disponibles")).toBeInTheDocument()
  expect(screen.getByText("12 biens disponibles")).toBeInTheDocument()
  expect(screen.getByText("01")).toBeInTheDocument()
  expect(screen.getByText("03")).toBeInTheDocument()

  const links = screen.getAllByRole("link", { name: /^Tout voir/ })
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    "/properties",
    "/properties",
    "/properties",
  ])
  expect(
    screen.getByRole("link", { name: "Tout voir : Penthouses & Duplex" })
  ).toBeInTheDocument()
})

test("le nombre de biens s'accorde : un seul, aucun", async () => {
  mockCollections([
    category({ id: "a", name: "Une", availableCount: 1 }),
    category({ id: "b", name: "Zéro", availableCount: 0 }),
  ])
  renderSection()

  expect(await screen.findByText("1 bien disponible")).toBeInTheDocument()
  expect(screen.getByText("Aucun bien disponible")).toBeInTheDocument()
})

test("un bien disponible a sa pastille or ; un bien indisponible, sa pastille rouge et sa photo en noir et blanc", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  const card = (name: string) => screen.getByText(name).closest("article")!

  expect(
    within(card("Villa Aurore")).getByText("Disponible")
  ).toBeInTheDocument()
  expect(
    within(card("Domaine des Cyprès")).getByText("Indisponible")
  ).toBeInTheDocument()
  expect(
    within(card("Hôtel Vasseur")).getByText("Indisponible")
  ).toBeInTheDocument()

  const photo = (name: string) => card(name).querySelector("img")!
  expect(photo("Villa Aurore")).not.toHaveClass("grayscale")
  expect(photo("Domaine des Cyprès")).toHaveClass("grayscale")
  expect(photo("Hôtel Vasseur")).toHaveClass("grayscale")
})

// jsdom n'a pas `matchMedia` : une version qui répond « oui » aux seules requêtes données.
function stubMediaQueries(matching: string[]) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: matching.includes(query),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
}

// Le calque de `ParallaxPhoto` qui porte chaque photo : c'est lui que le défilement déplace.
async function parallaxLayers() {
  await screen.findByText("Villa Aurore")
  const photos = [...document.querySelectorAll<HTMLElement>("#galerie img")]
  expect(photos).toHaveLength(12)
  return photos.map((photo) => photo.parentElement!)
}

test("les douze photos ont le parallax des biens d'exception : un décalage posé sur leur calque, jamais d'échelle", async () => {
  renderSection()

  for (const layer of await parallaxLayers()) {
    expect(layer.style.transform).toBe("translateY(-7.5%)")
    // Ni le cadre au-dessus ni la photo dessous ne portent de transformation : même au survol, la photo ne zoome pas.
    expect(layer.parentElement!.style.transform).toBe("")
    const photo = layer.querySelector("img")!
    expect(photo.style.transform).toBe("")
    // Ni classe d'échelle (`scale-…`, `hover:scale-…`) ni transition : « grayscale » n'en est pas une.
    expect(photo.className).not.toMatch(/\bscale-|transition-transform/)
  }
})

test("en mouvement réduit, les photos de la galerie restent posées : pas de parallax", async () => {
  stubMediaQueries(["(prefers-reduced-motion: reduce)"])
  renderSection()

  for (const layer of await parallaxLayers()) {
    expect(layer.style.transform).toBe("none")
  }
})

test("sur écran tactile, le parallax de la galerie est deux fois plus discret", async () => {
  stubMediaQueries(["(pointer: coarse)"])
  renderSection()

  for (const layer of await parallaxLayers()) {
    expect(layer.style.transform).toBe("translateY(-3.75%)")
  }
})

test("la carte entière mène à la fiche du bien, qu'il soit disponible ou pris", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  const card = (name: string) => screen.getByText(name).closest("article")!
  const open = (name: string) =>
    within(card(name)).getByRole("link", { name: `Voir la fiche de ${name}` })

  expect(open("Villa Aurore")).toHaveAttribute(
    "href",
    "/properties/gallery-villa-aurore"
  )
  expect(open("Domaine des Cyprès")).toHaveAttribute(
    "href",
    "/properties/gallery-domaine-des-cypres"
  )
  // Douze cartes, douze liens ; les trois « Tout voir » sont à part.
  expect(
    screen.getAllByRole("link", { name: /^Voir la fiche de / })
  ).toHaveLength(12)
})

test("le lien couvre toute la carte ; le rond de droite n'est plus un bouton mais une div décorative", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  const card = screen.getByText("Villa Aurore").closest("article")!
  const link = within(card).getByRole("link", {
    name: "Voir la fiche de Villa Aurore",
  })
  // Le lien est étiré sur la carte (il est vide : son nom vient de `aria-label`) ; le nom reste un titre à part.
  expect(link).toHaveClass("absolute", "inset-0")
  expect(link.parentElement).toBe(card)
  expect(link).toBeEmptyDOMElement()
  expect(
    within(card).getByRole("heading", { name: "Villa Aurore" })
  ).toBeInTheDocument()

  // Le rond : une `div` cachée aux lecteurs d'écran, sans bouton ni lien dedans (un seul lien par carte).
  const circle = card.querySelector(".size-6")!
  expect(circle.tagName).toBe("DIV")
  expect(circle).toHaveAttribute("aria-hidden", "true")
  expect(within(card).getAllByRole("link")).toHaveLength(1)
  expect(within(card).queryByRole("button")).not.toBeInTheDocument()
})

test("l'icône du rond s'anime au survol de la carte : la flèche glisse, la cloche d'un bien pris se balance, rien en mouvement réduit", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  const icon = (name: string) =>
    screen.getByText(name).closest("article")!.querySelector(".size-6 svg")!

  // Le survol est celui de la carte (`group` sur l'`article`), pas celui du rond.
  expect(screen.getByText("Villa Aurore").closest("article")).toHaveClass(
    "group"
  )
  expect(icon("Villa Aurore")).toHaveClass(
    "motion-safe:group-hover:animate-lux-arrow-slide",
    "motion-safe:group-focus-within:animate-lux-arrow-slide"
  )
  expect(icon("Domaine des Cyprès")).toHaveClass(
    "motion-safe:group-hover:animate-lux-bell-ring",
    "motion-safe:group-focus-within:animate-lux-bell-ring"
  )
})

test("le rond est de la taille du texte : 24 px sur mobile, 28 px dès sm, et le panneau n'a plus de hauteur fixe", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  const card = screen.getByText("Villa Aurore").closest("article")!
  const circle = card.querySelector(".size-6")!
  expect(circle).toHaveClass("size-6", "sm:size-7")
  // Le texte est dans `OverflowText` (un `span`) : la taille est sur le titre qui le contient.
  expect(
    within(card).getByRole("heading", { name: "Villa Aurore" })
  ).toHaveClass("text-xs", "sm:text-base")
  expect(circle.parentElement).not.toHaveClass("h-18.5")
})

test("les filtres sont regroupés dans un seul menu : un bouton « Filtres » les ouvre, aucun champ n'est posé dans la barre", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  // Fermé : un seul bouton, aucun champ ni « Valider ».
  expect(trigger()).toHaveAttribute("aria-expanded", "false")
  expect(screen.queryByRole("search")).not.toBeInTheDocument()
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument()
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument()
  expect(
    screen.queryByRole("button", { name: "Valider" })
  ).not.toBeInTheDocument()

  await openFilters()

  // Ouvert : la recherche, le type, la catégorie, la disponibilité et « Valider », dans cet ordre.
  expect(trigger()).toHaveAttribute("aria-expanded", "true")
  const form = screen.getByRole("search", { name: "Filtrer la galerie" })
  expect(within(form).getByRole("searchbox")).toBeInTheDocument()
  expect(
    within(form)
      .getAllByRole("combobox")
      .map((combobox) => combobox.getAttribute("aria-label"))
  ).toEqual(["Type de bien", "Catégorie", "Disponibilité"])
  expect(
    within(form).getByRole("button", { name: "Valider" })
  ).toBeInTheDocument()
  // Ce ne sont pas des `<select>` natifs.
  expect(document.querySelector("select")).toBeNull()
})

test("la liste « Type de bien » est un composant shadcn : « Tous les types » d'abord, puis les types visibles dans l'ordre de la base", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")
  await openFilters()

  // Fermée, elle affiche son choix courant.
  expect(list("Type de bien")).toHaveTextContent("Tous les types")
  click(list("Type de bien"))
  await waitFor(() =>
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["Tous les types", "Appartement", "Garage", "Prestige Sud"])
  )
})

test("la liste « Catégorie » propose « Toutes les catégories » d'abord, puis les catégories visibles lues en base", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")
  await openFilters()

  expect(list("Catégorie")).toHaveTextContent("Toutes les catégories")
  click(list("Catégorie"))
  await waitFor(() =>
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["Toutes les catégories", "Bureau", "Prestige"])
  )
  // Le navigateur ne relit pas ce que le serveur a préchargé : seule la section l'a demandé.
  expect(categoriesRead).toHaveBeenCalledTimes(1)
})

test("sans type ni catégorie visible, ou si leur lecture échoue, chaque liste n'a que son choix « tous » et le menu reste", async () => {
  types.mockRejectedValue(new Error("réseau"))
  categoriesRead.mockRejectedValue(new Error("réseau"))
  renderSection()
  await screen.findByText("Villa Aurore")
  await waitFor(() => expect(types).toHaveBeenCalled())
  await waitFor(() => expect(categoriesRead).toHaveBeenCalled())
  await openFilters()

  click(list("Type de bien"))
  expect(await screen.findAllByRole("option")).toHaveLength(1)
  expect(screen.getByRole("option")).toHaveTextContent("Tous les types")
  fireEvent.keyDown(list("Type de bien"), { key: "Escape" })
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
  click(list("Catégorie"))
  expect(await screen.findAllByRole("option")).toHaveLength(1)
  expect(screen.getByRole("option")).toHaveTextContent("Toutes les catégories")
})

test("avant son arrivée à l'écran, le bouton « Filtres » attend masqué, sans glissement : un simple fondu", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  // Le bouton est un `RevealItem`, enfant direct de la cascade de l'en-tête.
  const item = trigger().closest("[style]") as HTMLElement
  expect(item.style.opacity).toBe("0")
  // Ni translation ni échelle : seule l'opacité bouge.
  expect(item.style.transform).toBe("none")
})

test("« Valider » sans filtre mène à /properties tout court, et referme le menu", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")
  await openFilters()

  fireEvent.click(submit())

  expect(push).toHaveBeenCalledTimes(1)
  expect(push).toHaveBeenCalledWith("/properties")
  await waitFor(() =>
    expect(screen.queryByRole("search")).not.toBeInTheDocument()
  )
})

test("« Valider » mène à /properties avec la recherche, le type, la catégorie et la disponibilité en paramètres de l'URL", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")
  await openFilters()

  fireEvent.change(search(), { target: { value: "villa" } })
  await choose("Type de bien", "Garage")
  await choose("Catégorie", "Prestige")
  await choose("Disponibilité", "Disponible")
  // Rien ne part avant « Valider », et choisir dans une liste ne referme pas le menu.
  expect(push).not.toHaveBeenCalled()
  expect(screen.getByRole("search")).toBeInTheDocument()
  fireEvent.click(submit())

  expect(push).toHaveBeenCalledWith(
    "/properties?search=villa&typeId=type-garage&categoryId=cat-prestige&isAvailable=true"
  )
})

test("la saisie survit à la fermeture du menu : rouvert, il garde les filtres posés", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")
  await openFilters()

  fireEvent.change(search(), { target: { value: "cap ferrat" } })
  await choose("Catégorie", "Bureau")
  fireEvent.click(trigger())
  await waitFor(() =>
    expect(screen.queryByRole("search")).not.toBeInTheDocument()
  )

  await openFilters()
  expect(search()).toHaveValue("cap ferrat")
  expect(list("Catégorie")).toHaveTextContent("Bureau")
})

test("la touche Entrée dans la recherche valide aussi, et « Indisponible » devient isAvailable=false", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")
  await openFilters()

  fireEvent.change(search(), { target: { value: "cap ferrat" } })
  await choose("Disponibilité", "Indisponible")
  fireEvent.submit(search().closest("form")!)

  expect(push).toHaveBeenCalledWith(
    "/properties?search=cap+ferrat&isAvailable=false"
  )
})

test("« Valider » ne filtre pas la galerie : les douze cartes restent, elle n'est pas relue", async () => {
  const collections = vi.spyOn(GalleryMock, "collections")
  renderSection()
  await screen.findByText("Villa Aurore")
  await openFilters()

  fireEvent.change(search(), { target: { value: "zzzz" } })
  fireEvent.click(submit())

  expect(cardNames()).toHaveLength(12)
  expect(screen.queryByRole("status")).not.toBeInTheDocument()
  expect(collections).toHaveBeenCalledTimes(1)
})

test("sans aucune catégorie, la section garde son titre et son bouton de filtres, et dit que la galerie se prépare", async () => {
  mockCollections([])
  renderSection()

  const status = await screen.findByRole("status")
  expect(within(status).getByText("La galerie se prépare")).toBeInTheDocument()
  expect(
    screen.getByRole("heading", { level: 2, name: "Explorer par Catégorie" })
  ).toBeInTheDocument()
  // Les filtres mènent au catalogue complet : ils servent même sans catégorie à montrer.
  await openFilters()
  expect(screen.getByRole("search")).toBeInTheDocument()
  fireEvent.click(submit())
  expect(push).toHaveBeenCalledWith("/properties")
})

test("une erreur de chargement propose de réessayer, et la galerie se remplit au second essai", async () => {
  const collections = vi
    .spyOn(GalleryMock, "collections")
    .mockRejectedValue(new Error("réseau"))
  renderSection()

  const retry = await screen.findByRole("button", { name: "Réessayer" })
  expect(screen.getByRole("alert")).toBeInTheDocument()

  collections.mockResolvedValue([
    category({ properties: [property({ name: "Villa Revenue" })] }),
  ])
  fireEvent.click(retry)

  expect(await screen.findByText("Villa Revenue")).toBeInTheDocument()
  expect(screen.queryByRole("alert")).not.toBeInTheDocument()
})

// La section est un composant unique : c'est lui qui précharge ses lectures et qui s'éteint. Un composant serveur
// asynchrone est une simple fonction : on l'appelle et on regarde ce qu'il rend.
test("activée, la section précharge la galerie, les types et les catégories visibles côté serveur, et rend son contenu", async () => {
  getQueryClient().clear()
  const collections = vi.spyOn(GalleryMock, "collections")

  const element = await GallerySection()

  expect(isValidElement(element)).toBe(true)
  expect(collections).toHaveBeenCalledTimes(1)
  expect(GalleryServicesImpl.collections).not.toHaveBeenCalled()
  // Côté serveur, les types et les catégories se lisent par leur service, pas par la route.
  expect(serverTypes).toHaveBeenCalledTimes(1)
  expect(serverCategories).toHaveBeenCalledTimes(1)
  expect(types).not.toHaveBeenCalled()
  expect(categoriesRead).not.toHaveBeenCalled()
})

test("désactivée, la section ne rend rien et ne lit ni la galerie, ni les types, ni les catégories", async () => {
  getQueryClient().clear()
  const collections = vi.spyOn(GalleryMock, "collections")
  CATALOG_SECTIONS.gallery = false
  try {
    expect(await GallerySection()).toBeNull()
    expect(collections).not.toHaveBeenCalled()
    expect(serverTypes).not.toHaveBeenCalled()
    expect(serverCategories).not.toHaveBeenCalled()
  } finally {
    CATALOG_SECTIONS.gallery = true
  }
})
