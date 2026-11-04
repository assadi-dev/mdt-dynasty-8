import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"

import type {
  FeaturedProperties,
  FeaturedProperty,
} from "@/features/featured-properties/dto/schema"
import { FeaturedPropertiesSchema } from "@/features/featured-properties/dto/schema"

import { SelectionSection } from "../components/selection/selection-section"
import { FeaturedPropertiesMock } from "../mocks/featured-properties.mock"
import { fetchFeaturedPropertiesApi } from "../services/featured-properties.api"

afterEach(() => {
  vi.restoreAllMocks()
})

function renderSection() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <SelectionSection />
    </QueryClientProvider>
  )
}

// Un bien d'exception minimal, dont les tests changent ce qui les intéresse.
function property(overrides: Partial<FeaturedProperty> = {}): FeaturedProperty {
  return {
    id: "bien",
    name: "Bien",
    tagline: "Accroche.",
    address: "1 rue du Test, Secteur",
    isFurnished: true,
    chestType: "chest",
    chestCapacity: 350,
    coverUrl: null,
    ...overrides,
  }
}

function mockCollections(properties: FeaturedProperties) {
  vi.spyOn(FeaturedPropertiesMock, "collections").mockResolvedValue(properties)
}

test("le mock respecte le contrat de la route : au plus cinq biens, la forme du schéma", async () => {
  const properties = FeaturedPropertiesSchema.parse(
    await fetchFeaturedPropertiesApi()
  )

  expect(properties).toHaveLength(5)
  expect(properties[0].name).toBe("Villa Aurore")
})

test("la section affiche le titre, la grande carte puis les quatre vignettes dans l'ordre du back-office", async () => {
  renderSection()

  expect(
    await screen.findByRole("heading", {
      level: 2,
      name: "Nos Biens d'Exception",
    })
  ).toBeInTheDocument()

  const names = (await screen.findAllByRole("heading", { level: 3 })).map(
    (heading) => heading.textContent
  )
  expect(names).toEqual([
    "Villa Aurore",
    "Penthouse Belvédère",
    "Maison Perrine",
    "Loft Atelier Sud",
    "Duplex Horizon",
  ])
})

test("la grande carte montre le secteur, l'accroche et les pastilles meublé et coffre", async () => {
  renderSection()

  const card = (await screen.findByText("Villa Aurore")).closest("article")!
  const hero = within(card)

  expect(hero.getByText("Exclusivité Dynasty 8")).toBeInTheDocument()
  // L'adresse du mock se termine par le secteur : « Chemin des Cyprès, Cap Ferrat · Côte d'Azur ».
  expect(hero.getByText("Cap Ferrat · Côte d'Azur")).toBeInTheDocument()
  expect(
    hero.getByText("Terrasse de pierre, bassin à débordement.")
  ).toBeInTheDocument()
  expect(hero.getByText("Meublé")).toBeInTheDocument()
  expect(hero.getByText("Coffre 350 kg")).toBeInTheDocument()
})

test("un bien non meublé garde sa pastille grisée, un bien sans coffre n'a pas de pastille de coffre", async () => {
  mockCollections([property({ isFurnished: false, chestType: "none" })])
  renderSection()

  expect(await screen.findByText("Non meublé")).toBeInTheDocument()
  expect(screen.queryByText(/Coffre/)).not.toBeInTheDocument()
})

test("un coffre « sur demande » n'affiche pas de capacité", async () => {
  mockCollections([property({ chestType: "onRequest", chestCapacity: 0 })])
  renderSection()

  expect(await screen.findByText("Coffre sur demande")).toBeInTheDocument()
})

test("avec un seul bien d'exception, la grande carte est seule", async () => {
  mockCollections([property({ name: "Villa Seule" })])
  renderSection()

  expect(await screen.findByText("Villa Seule")).toBeInTheDocument()
  expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(1)
})

test("sans bien d'exception, la section disparaît", async () => {
  mockCollections([])
  renderSection()

  await waitFor(() => {
    expect(document.getElementById("selection")).not.toBeInTheDocument()
  })
  expect(
    screen.queryByRole("heading", { name: /Nos Biens/ })
  ).not.toBeInTheDocument()
})

test("une erreur de chargement propose de réessayer, et la section se remplit au second essai", async () => {
  const collections = vi
    .spyOn(FeaturedPropertiesMock, "collections")
    .mockRejectedValueOnce(new Error("réseau"))
  renderSection()

  const retry = await screen.findByRole("button", { name: "Réessayer" })
  expect(screen.getByRole("alert")).toBeInTheDocument()

  collections.mockResolvedValueOnce([property({ name: "Villa Revenue" })])
  fireEvent.click(retry)

  expect(await screen.findByText("Villa Revenue")).toBeInTheDocument()
  expect(screen.queryByRole("alert")).not.toBeInTheDocument()
})
