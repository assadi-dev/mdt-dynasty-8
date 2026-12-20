// La section lit la base par défaut ; ces tests jugent la mise en page sur les huit décorateurs fictifs (le chemin réel, par
// le service et par la route, est dans `decorators-section-database.test.tsx`). Le drapeau est lu à l'import des services :
// on le pose avant.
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
  PublicDecoratorsSchema,
  type PublicDecorator,
  type PublicDecorators,
} from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"
import { getQueryClient } from "@/lib/query-client"

import { DecoratorsContent } from "../components/decorators/decorators-content"
import { DecoratorsSection } from "../components/decorators/decorators-section"
import { SignaturesMock } from "../mocks/signatures.mock"
import { fetchLatestDecoratorsApi } from "../services/decorators.api"

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_USE_SIGNATURES_MOCK = "true"
})

// Le service tire l'accès à la base (et la validation de l'environnement) : il n'est ici jamais appelé, la section lit le mock.
vi.mock("@/features/decorators/services", () => ({
  DecoratorsServicesImpl: { latest: vi.fn() },
}))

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

// Embla (le carrousel shadcn) appelle `matchMedia` et `ResizeObserver` dès son montage, que jsdom n'a pas : on les simule,
// ici seulement. Un test qui veut le mouvement réduit ou l'écran tactile remplace `matchMedia` avant de rendre.
beforeEach(() => {
  stubMediaQueries([])
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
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
      <DecoratorsContent />
    </QueryClientProvider>
  )
}

function decorator(overrides: Partial<PublicDecorator> = {}): PublicDecorator {
  return {
    id: "decorateur",
    firstName: "Prénom",
    lastName: "Nom",
    decorationType: "Style",
    photoUrl: null,
    ...overrides,
  }
}

function mockCollections(decorators: PublicDecorators) {
  vi.spyOn(SignaturesMock, "collections").mockResolvedValue(decorators)
}

// Le bouton est posé à deux endroits, dont un seul est affiché selon la largeur ; jsdom n'applique pas les classes et
// les voit tous les deux : d'abord celui de l'intro, puis celui d'après le carrousel.
function ctaLinks() {
  return screen.getAllByRole("link", { name: "Voir les décorateurs" })
}

const NAMES = [
  "Léa Fontaine",
  "Marcus Reyes",
  "Amira Souad",
  "Julien Vasseur",
  "Camille Roche",
  "Étienne Marchand",
  "Théo Brandt",
  "Inès Moreau",
]

test("le mock respecte le contrat : huit décorateurs, la forme du schéma, sans coordonnées, tous avec portrait", async () => {
  const decorators = PublicDecoratorsSchema.parse(
    await fetchLatestDecoratorsApi()
  )

  expect(decorators).toHaveLength(8)
  expect(
    decorators.map((item) => `${item.firstName} ${item.lastName}`)
  ).toEqual(NAMES)
  // La vitrine n'embarque ni téléphone, ni email, ni expérience.
  for (const item of decorators) {
    expect(Object.keys(item).sort()).toEqual([
      "decorationType",
      "firstName",
      "id",
      "lastName",
      "photoUrl",
    ])
  }
  expect(decorators.every((item) => item.photoUrl !== null)).toBe(true)
  expect(new Set(decorators.map((item) => item.id)).size).toBe(8)
})

test("la section affiche l'eyebrow, le titre sur trois lignes lu d'un trait, le texte et le bouton vers la page des décorateurs", async () => {
  renderSection()

  expect(await screen.findByText("Les signatures")).toBeInTheDocument()
  expect(
    screen.getByRole("heading", {
      level: 2,
      name: "Ceux qui habillent nos murs",
    })
  ).toBeInTheDocument()
  expect(screen.getByText(/^Chacun son écriture/)).toBeInTheDocument()
  expect(ctaLinks()).toHaveLength(2)
  for (const link of ctaLinks()) {
    expect(link).toHaveAttribute("href", "/decorators")
  }
})

test("le bouton est à côté des flèches, et sous le carrousel en dessous de 380 px", async () => {
  renderSection()
  await screen.findByText("Léa Fontaine")

  const [beside, below] = ctaLinks()
  expect(beside.parentElement).toHaveClass("max-[380px]:hidden")
  const wrapper = below.closest(".hidden")!
  expect(wrapper).toHaveClass("max-[380px]:block")
  // Après la piste, dans le document.
  const track = document.querySelector("[data-slot=carousel-content]")!
  expect(track.compareDocumentPosition(below)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING
  )
})

test("les cartes du carrousel ne s'ouvrent pas : la fenêtre d'un décorateur est celle de la page /decorators", async () => {
  renderSection()
  await screen.findByText("Léa Fontaine")

  expect(
    screen.queryByRole("button", { name: /^Afficher la fiche de/ })
  ).not.toBeInTheDocument()
})

test("le carrousel est une région nommée de huit diapositives : un portrait, « Prénom Nom » et le style, dans l'ordre des derniers inscrits", async () => {
  renderSection()
  // La région existe dès le squelette : on attend les cartes avant de les compter.
  await screen.findByText("Léa Fontaine")

  const region = screen.getByRole("region", {
    name: "Les derniers décorateurs inscrits",
  })
  expect(region).toHaveAttribute("aria-roledescription", "carousel")
  expect(region.querySelectorAll("[data-slot=carousel-item]")).toHaveLength(8)

  expect(
    within(region)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent)
  ).toEqual(NAMES)
  expect(
    within(region).getByText("Méditerranéen chaleureux")
  ).toBeInTheDocument()
  expect(within(region).getByText("Maximalisme coloré")).toBeInTheDocument()
})

test("un décorateur sans photo montre ses initiales, un décorateur avec photo son portrait", async () => {
  mockCollections([
    decorator({ id: "a", firstName: "Nina", lastName: "Rossi" }),
    decorator({
      id: "b",
      firstName: "Léa",
      lastName: "Fontaine",
      photoUrl: "/mocks/decorators/lea-fontaine.jpg",
    }),
  ])
  renderSection()
  await screen.findByText("Nina Rossi")

  const card = (name: string) => screen.getByText(name).closest("article")!

  expect(within(card("Nina Rossi")).getByText("NR")).toBeInTheDocument()
  expect(card("Nina Rossi").querySelector("img")).toBeNull()

  const portrait = card("Léa Fontaine").querySelector("img")!
  expect(portrait).toHaveAttribute(
    "src",
    expect.stringContaining("lea-fontaine.jpg")
  )
  // Un seul portrait pour deux décorateurs.
  expect(document.querySelectorAll("#decorateurs img")).toHaveLength(1)
})

test("un portrait qui ne charge pas laisse ses initiales, jamais l'image de repli d'un bien", async () => {
  renderSection()
  await screen.findByText("Léa Fontaine")

  const card = screen.getByText("Léa Fontaine").closest("article")!
  fireEvent.error(card.querySelector("img")!)

  await waitFor(() => expect(card.querySelector("img")).toBeNull())
  expect(within(card).getByText("LF")).toBeInTheDocument()
  expect(document.body.innerHTML).not.toContain("property-fallback")
})

test("les flèches sont nommées ; au départ de la piste, « précédent » est éteinte", async () => {
  renderSection()
  await screen.findByText("Léa Fontaine")

  expect(
    screen.getByRole("button", { name: "Décorateurs précédents" })
  ).toBeDisabled()
  expect(
    screen.getByRole("button", { name: "Décorateurs suivants" })
  ).toBeInTheDocument()
})

// Le calque de `ParallaxPhoto` qui porte chaque portrait : c'est lui que le défilement déplace.
async function parallaxLayers() {
  await screen.findByText("Léa Fontaine")
  const photos = [...document.querySelectorAll<HTMLElement>("#decorateurs img")]
  expect(photos).toHaveLength(8)
  return photos.map((photo) => photo.parentElement!)
}

test("les portraits ont le parallax des biens : un décalage posé sur leur calque, jamais d'échelle", async () => {
  renderSection()

  for (const layer of await parallaxLayers()) {
    expect(layer.style.transform).toBe("translateY(-7.5%)")
    // Ni le cadre au-dessus ni la photo dessous ne portent de transformation.
    expect(layer.parentElement!.style.transform).toBe("")
    expect(layer.querySelector("img")!.style.transform).toBe("")
  }
})

test("en mouvement réduit, les portraits restent posés : pas de parallax", async () => {
  stubMediaQueries(["(prefers-reduced-motion: reduce)"])
  renderSection()

  for (const layer of await parallaxLayers()) {
    expect(layer.style.transform).toBe("none")
  }
})

test("sur écran tactile, le parallax des portraits est deux fois plus discret", async () => {
  stubMediaQueries(["(pointer: coarse)"])
  renderSection()

  for (const layer of await parallaxLayers()) {
    expect(layer.style.transform).toBe("translateY(-3.75%)")
  }
})

test("avant leur arrivée à l'écran, les huit cartes attendent masquées, 56 px plus bas : elles montent depuis le bas", async () => {
  renderSection()
  await screen.findByText("Léa Fontaine")

  // L'élément animé est le parent de la carte (dans sa diapositive).
  const cards = [
    ...document.querySelectorAll<HTMLElement>("#decorateurs article"),
  ].map((article) => article.parentElement!)
  expect(cards).toHaveLength(8)
  for (const card of cards) {
    expect(card.style.opacity).toBe("0")
    expect(card.style.transform).toBe("translateY(56px)")
  }
})

test("avant leur arrivée à l'écran, les sept éléments de l'intro attendent masqués, 48 px plus bas", async () => {
  renderSection()
  await screen.findByText("Les signatures")

  const eyebrow = screen.getByText("Les signatures").closest("[style]")!
  const lines = [
    ...screen
      .getByRole("heading", { level: 2 })
      .querySelectorAll<HTMLElement>(":scope > span"),
  ]
  const text = screen.getByText(/^Chacun son écriture/).closest("[style]")!
  const cta = ctaLinks()[0].closest("[style]")!
  const arrows = screen
    .getByRole("button", { name: "Décorateurs précédents" })
    .closest("[style]")!

  expect(lines).toHaveLength(3)
  const items = [eyebrow, ...lines, text, cta, arrows] as HTMLElement[]
  expect(new Set(items).size).toBe(7)
  for (const item of items) {
    expect(item.style.opacity).toBe("0")
    expect(item.style.transform).toBe("translateY(48px)")
  }
})

test("sans décorateur, la section garde son titre et son bouton, et dit que les signatures arrivent", async () => {
  mockCollections([])
  renderSection()

  const status = await screen.findByRole("status")
  expect(
    within(status).getByText("Nos décorateurs arrivent")
  ).toBeInTheDocument()
  expect(
    screen.getByRole("heading", {
      level: 2,
      name: "Ceux qui habillent nos murs",
    })
  ).toBeInTheDocument()
  expect(ctaLinks()).toHaveLength(2)
  expect(
    screen.getByRole("button", { name: "Décorateurs suivants" })
  ).toBeDisabled()
  expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument()
})

test("une erreur de chargement propose de réessayer, et le carrousel se remplit au second essai", async () => {
  const collections = vi
    .spyOn(SignaturesMock, "collections")
    .mockRejectedValue(new Error("réseau"))
  renderSection()

  const retry = await screen.findByRole("button", { name: "Réessayer" })
  expect(screen.getByRole("alert")).toBeInTheDocument()

  collections.mockResolvedValue([
    decorator({ firstName: "Revenue", lastName: "Dupont" }),
  ])
  fireEvent.click(retry)

  expect(await screen.findByText("Revenue Dupont")).toBeInTheDocument()
  expect(screen.queryByRole("alert")).not.toBeInTheDocument()
})

// La section est un composant unique : c'est lui qui précharge ses décorateurs et qui s'éteint. Un composant serveur
// asynchrone est une simple fonction : on l'appelle et on regarde ce qu'il rend.
test("activée, la section précharge les derniers décorateurs côté serveur et rend son contenu", async () => {
  getQueryClient().clear()
  const collections = vi.spyOn(SignaturesMock, "collections")

  const element = await DecoratorsSection()

  expect(isValidElement(element)).toBe(true)
  expect(collections).toHaveBeenCalledTimes(1)
  // En mode mock, rien n'est lu en base.
  expect(DecoratorsServicesImpl.latest).not.toHaveBeenCalled()
})

test("désactivée, la section ne rend rien et ne lit aucun décorateur", async () => {
  getQueryClient().clear()
  const collections = vi.spyOn(SignaturesMock, "collections")
  CATALOG_SECTIONS.decorators = false
  try {
    expect(await DecoratorsSection()).toBeNull()
    expect(collections).not.toHaveBeenCalled()
  } finally {
    CATALOG_SECTIONS.decorators = true
  }
})
