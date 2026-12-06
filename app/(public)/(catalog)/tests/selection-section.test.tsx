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

import type {
  FeaturedProperties,
  FeaturedProperty,
} from "@/features/featured-properties/dto/schema"
import { FeaturedPropertiesSchema } from "@/features/featured-properties/dto/schema"
import { getQueryClient } from "@/lib/query-client"

import { SelectionContent } from "../components/selection/selection-content"
import { SelectionSection } from "../components/selection/selection-section"
import { FeaturedPropertiesMock } from "../mocks/featured-properties.mock"
import { CATALOG_SECTIONS } from "@/constants/catalog"

import { fetchFeaturedPropertiesApi } from "../services/featured-properties.api"

// Ces tests jugent la mise en page sur les données fictives (le drapeau est posé avant les imports) ; le chemin **réel** est
// dans `selection-section-database.test.tsx`.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_USE_FEATURED_PROPERTIES_MOCK = "true"
})

// Le service tire l'accès à la base (et la validation de l'environnement) : il n'est ici jamais appelé, la section lit le mock.
vi.mock("@/features/featured-properties/services", () => ({
  FeaturedPropertiesServicesImpl: { collections: vi.fn() },
}))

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
      <SelectionContent />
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

test("la grande carte comme les vignettes mènent à la fiche de leur bien", async () => {
  mockCollections([
    property({ id: "grande", name: "Villa Aurore" }),
    property({ id: "vignette", name: "Loft Pillbox" }),
  ])
  renderSection()

  expect(
    await screen.findByRole("link", { name: "Voir la fiche de Villa Aurore" })
  ).toHaveAttribute("href", "/properties/grande")
  expect(
    screen.getByRole("link", { name: "Voir la fiche de Loft Pillbox" })
  ).toHaveAttribute("href", "/properties/vignette")
})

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
  const photos = [...document.querySelectorAll<HTMLElement>("#selection img")]
  expect(photos).toHaveLength(5)
  return photos.map((photo) => photo.parentElement!)
}

test("avant leur arrivée à l'écran, les cinq cartes entières attendent plus bas et réduites : la grande de 24 px, les quatre vignettes de 16 px", async () => {
  renderSection()
  await screen.findByText("Villa Aurore")

  // L'élément animé est le parent de la carte : bordure, photo, pied et pastilles changent d'échelle ensemble.
  const cards = [
    ...document.querySelectorAll<HTMLElement>("#selection article"),
  ]
  expect(cards).toHaveLength(5)
  const [hero, ...thumbnails] = cards
  expect(hero.parentElement!.style.transform).toBe(
    "translateY(24px) scale(0.95)"
  )
  expect(thumbnails).toHaveLength(4)
  for (const thumbnail of thumbnails) {
    expect(thumbnail.parentElement!.style.transform).toBe(
      "translateY(16px) scale(0.95)"
    )
  }
})

test("la photo ne change pas d'échelle : elle n'a que le décalage du parallax", async () => {
  renderSection()

  for (const layer of await parallaxLayers()) {
    expect(layer.style.transform).toBe("translateY(-7.5%)")
    // Ni le cadre au-dessus ni la photo dessous ne portent de transformation.
    expect(layer.parentElement!.style.transform).toBe("")
    expect(layer.querySelector("img")!.style.transform).toBe("")
  }
})

test("en mouvement réduit, les photos restent posées : pas de parallax", async () => {
  stubMediaQueries(["(prefers-reduced-motion: reduce)"])
  renderSection()

  for (const layer of await parallaxLayers()) {
    expect(layer.style.transform).toBe("none")
  }
})

test("sur écran tactile, le parallax est deux fois plus discret", async () => {
  stubMediaQueries(["(pointer: coarse)"])
  renderSection()

  for (const layer of await parallaxLayers()) {
    expect(layer.style.transform).toBe("translateY(-3.75%)")
  }
})

// Les deux tests suivants regardent la ligne de départ de la cascade : l'observateur d'intersection reçoit la marge que
// `RevealOnView` calcule à partir de `triggerAt`.
function captureObserverMargins() {
  const margins: string[] = []
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(_callback: unknown, options?: { rootMargin?: string }) {
        margins.push(options?.rootMargin ?? "")
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    }
  )
  return margins
}

test("la cascade part quand le texte « Notre sélection » atteint 60 % de la hauteur de l'écran", async () => {
  const margins = captureObserverMargins()
  renderSection()
  await screen.findByText("Villa Aurore")

  // L'écran est rogné de 40 % par le bas : la ligne de départ est à 60 % depuis le haut.
  expect(margins).toContain("0px 0px -40% 0px")
})

test("le texte « Notre sélection » est le premier élément de ce que l'observateur surveille", async () => {
  renderSection()

  const eyebrow = await screen.findByText("Notre sélection")
  const observed = eyebrow.closest("section")!.querySelector("section > div")!
  // Le bloc surveillé commence par l'en-tête : son haut est celui du texte.
  expect(observed.firstElementChild!.contains(eyebrow)).toBe(true)
})

// La section est un composant unique : c'est lui qui précharge ses biens et qui s'éteint. Un composant serveur
// asynchrone est une simple fonction : on l'appelle et on regarde ce qu'il rend.
test("activée, la section précharge les biens côté serveur et rend son contenu", async () => {
  getQueryClient().clear()
  const collections = vi.spyOn(FeaturedPropertiesMock, "collections")

  const element = await SelectionSection()

  expect(isValidElement(element)).toBe(true)
  expect(collections).toHaveBeenCalledTimes(1)
})

test("désactivée, la section ne rend rien et ne lit aucun bien", async () => {
  getQueryClient().clear()
  const collections = vi.spyOn(FeaturedPropertiesMock, "collections")
  CATALOG_SECTIONS.selection = false
  try {
    expect(await SelectionSection()).toBeNull()
    expect(collections).not.toHaveBeenCalled()
  } finally {
    CATALOG_SECTIONS.selection = true
  }
})

// L'en-tête entre lui aussi en cascade, avant les cartes : chaque élément est un `RevealItem` qui attend plus bas.
test("avant leur arrivée à l'écran, l'eyebrow, les deux moitiés du titre et le sous-titre attendent chacun plus bas", async () => {
  renderSection()

  const eyebrow = (await screen.findByText("Notre sélection")).closest(
    "[style]"
  ) as HTMLElement
  const [title, accent] = [
    ...screen
      .getByRole("heading", { level: 2 })
      .querySelectorAll<HTMLElement>(":scope > span"),
  ]
  const subtitle = screen
    .getByText(/^Cinq adresses/)
    .closest("[style]") as HTMLElement

  expect(eyebrow.style.transform).toContain("translateY(10px)")
  expect(title.style.transform).toContain("translateY(20px)")
  expect(accent.style.transform).toContain("translateY(20px)")
  expect(subtitle.style.transform).toContain("translateY(12px)")
  for (const part of [eyebrow, title, accent, subtitle]) {
    expect(part.style.opacity).toBe("0")
  }
  // Le nom accessible du titre reste d'un trait malgré ses deux moitiés animées.
  expect(
    screen.getByRole("heading", { level: 2, name: "Nos Biens d'Exception" })
  ).toBeInTheDocument()
})
