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
import { fetchVisiblePropertyTypesApi } from "../services/property-types.api"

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

const TYPES = [
  { id: "type-appartement", name: "Appartement" },
  { id: "type-garage", name: "Garage" },
  { id: "type-prestige-sud", name: "Prestige Sud" },
]

const types = vi.mocked(fetchVisiblePropertyTypesApi)
const serverTypes = vi.mocked(PropertyTypesServicesImpl.visible)

beforeEach(() => {
  push.mockClear()
  types.mockResolvedValue(TYPES)
  serverTypes.mockResolvedValue(TYPES)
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

const search = () =>
  screen.getByRole("searchbox", { name: "Rechercher une adresse" })
const list = (name: string) => screen.getByRole("combobox", { name })
const submit = () => screen.getByRole("button", { name: "Valider" })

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
    toPropertiesUrl({
      search: "  villa ",
      typeId: "type-garage",
      isAvailable: "true",
    })
  ).toBe("/properties?search=villa&typeId=type-garage&isAvailable=true")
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

test("le bouton de chaque carte mène à la fiche du bien, qu'il soit disponible ou pris", async () => {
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
  // Douze cartes, douze boutons ; les trois « Tout voir » sont à part.
  expect(
    screen.getAllByRole("link", { name: /^Voir la fiche de / })
  ).toHaveLength(12)
})

test("le bouton est de la taille du texte : 24 px sur mobile, 28 px dès sm, et le panneau n'a plus de hauteur fixe", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  const card = screen.getByText("Villa Aurore").closest("article")!
  const button = within(card).getByRole("link", {
    name: "Voir la fiche de Villa Aurore",
  })
  expect(button).toHaveClass("size-6", "sm:size-7")
  expect(screen.getByText("Villa Aurore")).toHaveClass(
    "text-xs",
    "sm:text-base"
  )
  expect(button.parentElement).not.toHaveClass("h-18.5")
})

test("la liste « Type de bien » est un composant shadcn : « Tous les types » d'abord, puis les types visibles dans l'ordre de la base", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  // Fermée, elle affiche son choix courant.
  expect(list("Type de bien")).toHaveTextContent("Tous les types")
  click(list("Type de bien"))
  await waitFor(() =>
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["Tous les types", "Appartement", "Garage", "Prestige Sud"])
  )
  // Les catégories de la galerie ne sont plus un filtre, et le texte « catégories » a disparu de la barre.
  expect(screen.queryByText("Toutes catégories")).not.toBeInTheDocument()
  expect(
    screen.queryByRole("combobox", { name: "Catégorie" })
  ).not.toBeInTheDocument()
  // Ce ne sont plus des `<select>` natifs.
  expect(document.querySelector("#galerie select")).toBeNull()
})

test("sans type visible, ou si leur lecture échoue, la liste n'a que « Tous les types » et la barre reste", async () => {
  types.mockRejectedValue(new Error("réseau"))
  renderSection()
  await screen.findByText("Villa Aurore")

  await waitFor(() => expect(types).toHaveBeenCalled())
  click(list("Type de bien"))
  expect(await screen.findAllByRole("option")).toHaveLength(1)
  expect(submit()).toBeInTheDocument()
})

test("avant leur arrivée à l'écran, les quatre éléments de la barre attendent masqués, sans glissement : un simple fondu", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  // Chaque élément est un `RevealItem`, enfant direct du formulaire.
  const items = [
    search(),
    list("Type de bien"),
    list("Disponibilité"),
    submit(),
  ].map((element) => element.closest("form > div") as HTMLElement)

  expect(new Set(items).size).toBe(4)
  for (const item of items) {
    expect(item.style.opacity).toBe("0")
    // Ni translation ni échelle : seul l'opacité bouge.
    expect(item.style.transform).toBe("none")
  }
})

test("« Valider » sans filtre mène à /properties tout court", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  fireEvent.click(submit())

  expect(push).toHaveBeenCalledTimes(1)
  expect(push).toHaveBeenCalledWith("/properties")
})

test("« Valider » mène à /properties avec la recherche, le type et la disponibilité en paramètres de l'URL", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  fireEvent.change(search(), { target: { value: "villa" } })
  await choose("Type de bien", "Garage")
  await choose("Disponibilité", "Disponible")
  // Rien ne part avant « Valider ».
  expect(push).not.toHaveBeenCalled()
  fireEvent.click(submit())

  expect(push).toHaveBeenCalledWith(
    "/properties?search=villa&typeId=type-garage&isAvailable=true"
  )
})

test("la touche Entrée dans la recherche valide aussi, et « Indisponible » devient isAvailable=false", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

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

  fireEvent.change(search(), { target: { value: "zzzz" } })
  fireEvent.click(submit())

  expect(cardNames()).toHaveLength(12)
  expect(screen.queryByRole("status")).not.toBeInTheDocument()
  expect(collections).toHaveBeenCalledTimes(1)
})

test("sans aucune catégorie, la section garde son titre et sa barre de filtres, et dit que la galerie se prépare", async () => {
  mockCollections([])
  renderSection()

  const status = await screen.findByRole("status")
  expect(within(status).getByText("La galerie se prépare")).toBeInTheDocument()
  expect(
    screen.getByRole("heading", { level: 2, name: "Explorer par Catégorie" })
  ).toBeInTheDocument()
  // La barre mène au catalogue complet : elle sert même sans catégorie à montrer.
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
test("activée, la section précharge la galerie et les types visibles côté serveur, et rend son contenu", async () => {
  getQueryClient().clear()
  const collections = vi.spyOn(GalleryMock, "collections")

  const element = await GallerySection()

  expect(isValidElement(element)).toBe(true)
  expect(collections).toHaveBeenCalledTimes(1)
  // Côté serveur, les types se lisent par le service, pas par la route.
  expect(serverTypes).toHaveBeenCalledTimes(1)
  expect(types).not.toHaveBeenCalled()
})

test("désactivée, la section ne rend rien et ne lit ni la galerie ni les types", async () => {
  getQueryClient().clear()
  const collections = vi.spyOn(GalleryMock, "collections")
  CATALOG_SECTIONS.gallery = false
  try {
    expect(await GallerySection()).toBeNull()
    expect(collections).not.toHaveBeenCalled()
    expect(serverTypes).not.toHaveBeenCalled()
  } finally {
    CATALOG_SECTIONS.gallery = true
  }
})
