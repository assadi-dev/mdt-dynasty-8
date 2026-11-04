import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { isValidElement } from "react"
import { afterEach, expect, test, vi } from "vitest"

import { CATALOG_SECTIONS } from "@/constants/catalog"
import {
  GallerySchema,
  type Gallery,
  type GalleryCategory,
  type GalleryProperty,
} from "@/features/gallery/dto/schema"
import { getQueryClient } from "@/lib/query-client"

import { GalleryContent } from "../components/gallery/gallery-content"
import { GallerySection } from "../components/gallery/gallery-section"
import { GalleryMock } from "../mocks/gallery.mock"
import { fetchGalleryApi } from "../services/gallery.api"
import {
  EMPTY_GALLERY_FILTERS,
  isGalleryFiltered,
  toGalleryQuery,
} from "../services/gallery.utils"

afterEach(() => {
  vi.restoreAllMocks()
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
    address: "1 rue du Test, Secteur",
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
  screen.getByRole("textbox", { name: "Rechercher une adresse" })
const availability = () =>
  screen.getByRole("combobox", { name: "Disponibilité" })
const category_ = () => screen.getByRole("combobox", { name: "Catégorie" })
const submit = () => screen.getByRole("button", { name: "Valider" })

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

test("le mock filtre comme la route : disponibilité, recherche sans accent ni casse, catégorie, catégories vides retirées", async () => {
  const names = (gallery: Gallery) =>
    gallery.flatMap((item) => item.properties.map((bien) => bien.name))

  expect(
    names(await GalleryMock.collections({ availability: "unavailable" }))
  ).toEqual(["Domaine des Cyprès", "Penthouse Odéon", "Hôtel Vasseur"])
  expect(names(await GalleryMock.collections({ search: "CYPRES" }))).toEqual([
    "Villa Aurore",
    "Domaine des Cyprès",
  ])
  // Chaque mot doit se retrouver, dans l'ordre que l'on veut, dans le nom ou l'adresse.
  expect(
    names(await GalleryMock.collections({ search: "paleto perrine" }))
  ).toEqual(["Maison Perrine"])

  const onlyHouses = await GalleryMock.collections({
    categoryId: "maisons-de-ville",
  })
  expect(onlyHouses.map((item) => item.id)).toEqual(["maisons-de-ville"])
  // Le nombre de biens disponibles décrit la catégorie, il ne suit pas les filtres.
  expect(onlyHouses[0].availableCount).toBe(18)

  expect(await GalleryMock.collections({ search: "zzzz" })).toEqual([])
})

test("un brouillon vide ne filtre rien, un filtre posé se retrouve dans la requête", () => {
  expect(toGalleryQuery(EMPTY_GALLERY_FILTERS)).toEqual({})
  expect(isGalleryFiltered({})).toBe(false)

  const query = toGalleryQuery({
    search: "  villa ",
    categoryId: "villas-domaines",
    availability: "available",
  })
  expect(query).toEqual({
    search: "villa",
    categoryId: "villas-domaines",
    availability: "available",
  })
  expect(isGalleryFiltered(query)).toBe(true)
  // Que des espaces : pas de recherche.
  expect(toGalleryQuery({ ...EMPTY_GALLERY_FILTERS, search: "   " })).toEqual(
    {}
  )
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
  // « Villas & Domaines » est aussi un choix de la liste « Catégorie » : on cible le titre de la catégorie.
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

test("un bien disponible a sa pastille or ; un bien réservé ou loué, sa pastille rouge et sa photo en noir et blanc", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  const card = (name: string) => screen.getByText(name).closest("article")!

  expect(
    within(card("Villa Aurore")).getByText("Disponible")
  ).toBeInTheDocument()
  expect(
    within(card("Domaine des Cyprès")).getByText("Réservé")
  ).toBeInTheDocument()
  expect(within(card("Hôtel Vasseur")).getByText("Loué")).toBeInTheDocument()

  const photo = (name: string) => card(name).querySelector("img")!
  expect(photo("Villa Aurore")).not.toHaveClass("grayscale")
  expect(photo("Domaine des Cyprès")).toHaveClass("grayscale")
  expect(photo("Hôtel Vasseur")).toHaveClass("grayscale")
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

test("rien n'est filtré avant « Valider » : le brouillon ne relit pas la galerie", async () => {
  const collections = vi.spyOn(GalleryMock, "collections")
  renderSection()
  await screen.findByText("Villa Aurore")

  fireEvent.change(availability(), { target: { value: "unavailable" } })
  fireEvent.change(search(), { target: { value: "cypres" } })

  expect(cardNames()).toHaveLength(12)
  expect(collections).toHaveBeenCalledTimes(1)
  expect(collections).toHaveBeenCalledWith({})
})

test("« Valider » filtre par disponibilité, puis par recherche et par catégorie", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  fireEvent.change(availability(), { target: { value: "unavailable" } })
  fireEvent.click(submit())
  await waitFor(() => expect(cardNames()).toHaveLength(3))
  expect(cardNames()).toEqual([
    "Domaine des Cyprès",
    "Penthouse Odéon",
    "Hôtel Vasseur",
  ])
  // Les catégories gardent leur rang d'affichage, et la liste des catégories reste entière.
  expect(within(category_()).getAllByRole("option")).toHaveLength(4)

  fireEvent.change(availability(), { target: { value: "" } })
  fireEvent.change(category_(), { target: { value: "penthouses-duplex" } })
  fireEvent.change(search(), { target: { value: "odeon" } })
  fireEvent.submit(search().closest("form")!)
  await waitFor(() => expect(cardNames()).toEqual(["Penthouse Odéon"]))
  expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(1)
})

test("sans résultat, l'état vide l'annonce, garde la barre et « Réinitialiser » remet la galerie entière", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  fireEvent.change(search(), { target: { value: "zzzz" } })
  fireEvent.click(submit())

  const status = await screen.findByRole("status")
  expect(
    within(status).getByText("Aucun bien ne correspond")
  ).toBeInTheDocument()
  expect(screen.queryAllByRole("heading", { level: 4 })).toHaveLength(0)
  // La barre reste : le visiteur peut changer sa recherche sans repasser par l'état vide.
  expect(search()).toHaveValue("zzzz")

  fireEvent.click(
    within(status).getByRole("button", { name: "Réinitialiser les filtres" })
  )
  await waitFor(() => expect(cardNames()).toHaveLength(12))
  expect(screen.queryByRole("status")).not.toBeInTheDocument()
  expect(search()).toHaveValue("")
  expect(availability()).toHaveValue("")
})

test("sans aucune catégorie, la section garde son titre et dit que la galerie se prépare, sans barre de filtres", async () => {
  mockCollections([])
  renderSection()

  const status = await screen.findByRole("status")
  expect(within(status).getByText("La galerie se prépare")).toBeInTheDocument()
  // Pas de bouton à proposer : rien n'a été filtré.
  expect(within(status).queryByRole("button")).not.toBeInTheDocument()
  expect(
    screen.getByRole("heading", { level: 2, name: "Explorer par Catégorie" })
  ).toBeInTheDocument()
  expect(screen.queryByRole("search")).not.toBeInTheDocument()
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

// La section est un composant unique : c'est lui qui précharge la galerie et qui s'éteint. Un composant serveur
// asynchrone est une simple fonction : on l'appelle et on regarde ce qu'il rend.
test("activée, la section précharge la galerie côté serveur et rend son contenu", async () => {
  getQueryClient().clear()
  const collections = vi.spyOn(GalleryMock, "collections")

  const element = await GallerySection()

  expect(isValidElement(element)).toBe(true)
  expect(collections).toHaveBeenCalledTimes(1)
  expect(collections).toHaveBeenCalledWith({})
})

test("désactivée, la section ne rend rien et ne lit aucune catégorie", async () => {
  getQueryClient().clear()
  const collections = vi.spyOn(GalleryMock, "collections")
  CATALOG_SECTIONS.gallery = false
  try {
    expect(await GallerySection()).toBeNull()
    expect(collections).not.toHaveBeenCalled()
  } finally {
    CATALOG_SECTIONS.gallery = true
  }
})
