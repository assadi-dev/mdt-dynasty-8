import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import { isValidElement } from "react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { CATALOG_SECTIONS } from "@/constants/catalog"
import type { Gallery } from "@/features/gallery/dto/schema"
import { GalleryServicesImpl } from "@/features/gallery/services"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { getQueryClient } from "@/lib/query-client"

import { GalleryContent } from "../components/gallery/gallery-content"
import { GallerySection } from "../components/gallery/gallery-section"
import { GalleryMock } from "../mocks/gallery.mock"
import { fetchGalleryApi } from "../services/gallery.api"
import { loadGallery } from "../services/gallery.server"

// Le chemin **réel** de la section « Explorer par Catégorie » : la galerie publiée par le back-office, lue en base par le
// service public côté serveur, par la route côté navigateur. Le drapeau de mock n'est pas posé ici (c'est
// `gallery-section.test.tsx` qui le pose, pour juger la mise en page). Les services tirent l'accès à la base : on les
// remplace.
vi.mock("@/features/gallery/services", () => ({
  GalleryServicesImpl: { collections: vi.fn() },
}))
vi.mock("@/features/property-types/services", () => ({
  PropertyTypesServicesImpl: { visible: vi.fn() },
}))
vi.mock("@/features/property-categories/services", () => ({
  PropertyCategoriesServicesImpl: { visible: vi.fn() },
}))
// Les filtres mènent à `/properties`.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

const collections = vi.mocked(GalleryServicesImpl.collections)
const serverTypes = vi.mocked(PropertyTypesServicesImpl.visible)
const serverCategories = vi.mocked(PropertyCategoriesServicesImpl.visible)

const IN_DATABASE: Gallery = [
  {
    id: "bureau",
    name: "Bureau",
    availableCount: 2,
    properties: [
      {
        id: "bb-c3",
        name: "BB C3 Noir et Blanc",
        status: "available",
        coverUrl: "/api/v1/media?key=photos%2Fproperties%2F1.jpg",
      },
      {
        id: "top1",
        name: "Top1Appart",
        status: "unavailable",
        coverUrl: null,
      },
    ],
  },
  {
    id: "appartement",
    name: "Appartement",
    availableCount: 1,
    properties: [
      {
        id: "sdsd",
        name: "sdsd",
        status: "available",
        coverUrl: "/api/v1/media?key=photos%2F2.jpg",
      },
    ],
  },
]

beforeEach(() => {
  collections.mockReset()
  collections.mockResolvedValue(IN_DATABASE)
  serverTypes.mockResolvedValue([])
  serverCategories.mockResolvedValue([])
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

// La route que le navigateur appelle : `GET /api/v1/gallery` pour la galerie, les types et les catégories visibles pour les
// listes des filtres.
function stubRoutes(gallery: unknown, init: ResponseInit = { status: 200 }) {
  const fetchMock = vi.fn(async (url: string) =>
    url === "/api/v1/gallery"
      ? Response.json(gallery, init)
      : Response.json([], { status: 200 })
  )
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

function renderContent() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <GalleryContent />
    </QueryClientProvider>
  )
}

test("côté serveur, la section lit la galerie en base par le service public, pas le mock ni la route", async () => {
  getQueryClient().clear()
  const mock = vi.spyOn(GalleryMock, "collections")
  const fetchMock = stubRoutes([])

  const element = await GallerySection()

  expect(isValidElement(element)).toBe(true)
  expect(collections).toHaveBeenCalledTimes(1)
  expect(mock).not.toHaveBeenCalled()
  // Une URL relative ne se résout pas côté serveur : la section ne passe pas par `fetch`.
  expect(fetchMock).not.toHaveBeenCalled()
})

test("`loadGallery` rend ce que le service lit", async () => {
  expect(await loadGallery()).toEqual(IN_DATABASE)
})

test("désactivée, la section ne lit pas la galerie en base", async () => {
  getQueryClient().clear()
  CATALOG_SECTIONS.gallery = false
  try {
    expect(await GallerySection()).toBeNull()
    expect(collections).not.toHaveBeenCalled()
  } finally {
    CATALOG_SECTIONS.gallery = true
  }
})

test("côté navigateur, la lecture appelle la route publique et valide sa réponse", async () => {
  const fetchMock = stubRoutes(IN_DATABASE)

  expect(await fetchGalleryApi()).toEqual(IN_DATABASE)

  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/v1/gallery",
    expect.objectContaining({})
  )
  // Rien n'est lu en base par le navigateur.
  expect(collections).not.toHaveBeenCalled()
})

test("la lecture refuse une réponse qui n'a pas la forme attendue : plus de quatre biens, un statut inconnu, ou plus de dix catégories", async () => {
  const property = IN_DATABASE[0].properties[0]

  stubRoutes([
    {
      ...IN_DATABASE[0],
      properties: Array.from({ length: 5 }, (_, index) => ({
        ...property,
        id: `bien-${index}`,
      })),
    },
  ])
  await expect(fetchGalleryApi()).rejects.toThrow()

  stubRoutes([
    { ...IN_DATABASE[0], properties: [{ ...property, status: "rented" }] },
  ])
  await expect(fetchGalleryApi()).rejects.toThrow()

  stubRoutes(
    Array.from({ length: 11 }, (_, index) => ({
      ...IN_DATABASE[0],
      id: `categorie-${index}`,
    }))
  )
  await expect(fetchGalleryApi()).rejects.toThrow()
})

test("une erreur de la route est levée", async () => {
  stubRoutes({ message: "Panne." }, { status: 500 })
  await expect(fetchGalleryApi()).rejects.toThrow()
})

test("la section affiche la galerie de la base : ses catégories dans l'ordre, leur nombre de biens disponibles, les biens et l'état de chacun", async () => {
  stubRoutes(IN_DATABASE)
  renderContent()

  expect(await screen.findByText("BB C3 Noir et Blanc")).toBeInTheDocument()
  expect(
    screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent)
  ).toEqual(["Bureau", "Appartement"])
  expect(screen.getByText("2 biens disponibles")).toBeInTheDocument()
  expect(screen.getByText("1 bien disponible")).toBeInTheDocument()
  expect(
    screen
      .getAllByRole("heading", { level: 4 })
      .map((heading) => heading.textContent)
  ).toEqual(["BB C3 Noir et Blanc", "Top1Appart", "sdsd"])
  // Une carte indisponible le dit.
  expect(screen.getAllByText("Indisponible")).toHaveLength(1)
  // Deux photos viennent du média ; la carte sans photo a son image de secours, pas une adresse de média.
  await waitFor(() =>
    expect(
      [...document.querySelectorAll("#galerie img")].filter((image) =>
        decodeURIComponent(image.getAttribute("src") ?? "").includes(
          "/api/v1/media"
        )
      )
    ).toHaveLength(2)
  )
})

test("une galerie vide en base dit que la galerie se prépare, sous l'en-tête et le bouton de filtres", async () => {
  stubRoutes([])
  renderContent()

  const status = await screen.findByRole("status")
  expect(within(status).getByText("La galerie se prépare")).toBeInTheDocument()
  expect(
    screen.getByRole("heading", { level: 2, name: "Explorer par Catégorie" })
  ).toBeInTheDocument()
  expect(screen.getByRole("button", { name: /Filtres/ })).toBeInTheDocument()
})
