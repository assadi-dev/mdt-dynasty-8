import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { useReducedMotion } from "motion/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import type { CatalogProperty } from "@/features/properties/dto/schema"

import { SimilarProperties } from "../components/similar-properties"
import { SIMILAR_PROPERTIES } from "../services/similar-properties.queries"

// `useReducedMotion` est celui de Motion : les cartes (parallaxe) gardent le vrai, seule cette lecture est pilotée.
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  useReducedMotion: vi.fn(() => false),
}))

const ID = "c2ae7c22-df4a-49df-b342-b634cd73f437"

const similar = (count: number): CatalogProperty[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `similar-${index + 1}`,
    name: `Bien similaire ${index + 1}`,
    status: "available",
    coverUrl: null,
  }))

// La mise en page d'un écran de 390 px, que jsdom ne calcule pas : la rangée fait 390 de large pour 977 de contenu
// (marge de 16, trois cartes de 304 séparées de 16, marge de 16 : la dernière position de défilement est 587) ; une carte
// masquée (`max-sm:hidden`) n'a pas de largeur.
const CARD_STEP = 320
const SCROLL_WIDTH = 977
const CLIENT_WIDTH = 390
const MAX_SCROLL = SCROLL_WIDTH - CLIENT_WIDTH

const originals = {
  scrollWidth: Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "scrollWidth"
  ),
  clientWidth: Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "clientWidth"
  ),
  offsetWidth: Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "offsetWidth"
  ),
}

function stubRailLayout() {
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
    configurable: true,
    get: () => SCROLL_WIDTH,
  })
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get: () => CLIENT_WIDTH,
  })
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return this.classList.contains("max-sm:hidden") ? 0 : 304
    },
  })
}

function restoreRailLayout() {
  for (const [name, descriptor] of Object.entries(originals)) {
    if (descriptor)
      Object.defineProperty(HTMLElement.prototype, name, descriptor)
  }
}

function renderSection(count: number) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60 * 1000 } },
  })
  // La liste préchargée par `page.tsx` : la section la lit sans requête.
  queryClient.setQueryData(SIMILAR_PROPERTIES.collection(ID), similar(count))
  render(
    <QueryClientProvider client={queryClient}>
      <SimilarProperties propertyId={ID} />
    </QueryClientProvider>
  )
  return screen.getByRole("region", { name: "Biens similaires" })
}

// La rangée telle que le navigateur la mesure : chaque carte a son bord gauche (relatif à l'écran, donc décalé par le
// défilement), et `scrollTo` est espionné. Renvoie de quoi simuler un défilement au doigt.
function mountRail(section: HTMLElement) {
  const list = within(section).getByRole("list") as HTMLUListElement
  let scrollLeft = 0
  Object.defineProperty(list, "scrollLeft", {
    configurable: true,
    get: () => scrollLeft,
  })
  list.getBoundingClientRect = () => ({ left: 0 }) as DOMRect
  within(list)
    .getAllByRole("listitem")
    .forEach((item, index) => {
      item.getBoundingClientRect = () =>
        ({ left: index * CARD_STEP - scrollLeft }) as DOMRect
    })
  const scrollTo = vi.fn()
  list.scrollTo = scrollTo
  return {
    scrollTo,
    // Un défilement au doigt : le navigateur change `scrollLeft` et émet `scroll`.
    scrollBy(left: number) {
      scrollLeft = left
      fireEvent.scroll(list)
    },
  }
}

const previousButton = () =>
  screen.getByRole("button", { name: "Bien précédent" })
const nextButton = () => screen.getByRole("button", { name: "Bien suivant" })

beforeEach(() => {
  vi.mocked(useReducedMotion).mockReturnValue(false)
  stubRailLayout()
})

afterEach(() => {
  restoreRailLayout()
})

describe("flèches du carousel mobile des biens similaires", () => {
  test("deux flèches, des icônes seules (leur nom accessible est « Bien précédent » / « Bien suivant »), mobile seulement", () => {
    const section = renderSection(4)

    const previous = within(section).getByRole("button", {
      name: "Bien précédent",
    })
    const next = within(section).getByRole("button", { name: "Bien suivant" })
    // Une icône, aucun texte visible.
    for (const button of [previous, next]) {
      expect(button).toHaveTextContent("")
      expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
    }
    // Dès `sm`, la rangée est une grille qui ne défile pas : les flèches n'existent que jusque-là.
    expect(previous.parentElement).toHaveClass("sm:hidden")
    expect(previous.parentElement).toBe(next.parentElement)
    // À droite du titre, sur la même ligne.
    const heading = within(section).getByRole("heading", { level: 2 })
    expect(heading.closest("div.flex")).toBe(
      previous.parentElement?.parentElement
    )
  })

  test("trois cartes ou deux : les flèches sont là ; une seule carte : rien à faire défiler, pas de flèches", () => {
    for (const count of [5, 4, 3, 2]) {
      const section = renderSection(count)
      expect(
        within(section).getByRole("button", { name: "Bien suivant" })
      ).toBeInTheDocument()
      document.body.innerHTML = ""
    }

    const section = renderSection(1)
    expect(within(section).queryByRole("button")).not.toBeInTheDocument()
    // La section et sa carte restent.
    expect(within(section).getAllByRole("listitem")).toHaveLength(1)
  })

  test("au début de la rangée : « précédent » est éteint, « suivant » actif", () => {
    renderSection(4)

    expect(previousButton()).toBeDisabled()
    expect(nextButton()).toBeEnabled()
  })

  test("« suivant » fait défiler d'une carte, jusqu'au bout de la rangée (la dernière position est le bout, même sans la place)", () => {
    const rail = mountRail(renderSection(4))

    fireEvent.click(nextButton())
    expect(rail.scrollTo).toHaveBeenLastCalledWith({
      left: CARD_STEP,
      behavior: "smooth",
    })

    // Le défilement a eu lieu : on est sur la 2ᵉ carte. La 3ᵉ commencerait à 640, au-delà du bout de la rangée (587).
    rail.scrollBy(CARD_STEP)
    fireEvent.click(nextButton())
    expect(rail.scrollTo).toHaveBeenLastCalledWith({
      left: MAX_SCROLL,
      behavior: "smooth",
    })
  })

  test("la 4ᵉ carte, masquée sur mobile, n'est pas une étape du défilement", () => {
    const rail = mountRail(renderSection(4))

    // Les 3 premières cartes sont à 0, 320 et 640 ; la 4ᵉ (960) n'existe pas dans le carousel.
    rail.scrollBy(MAX_SCROLL)
    expect(nextButton()).toBeDisabled()
    fireEvent.click(nextButton())
    expect(rail.scrollTo).not.toHaveBeenCalledWith(
      expect.objectContaining({ left: 960 })
    )
  })

  test("à la fin de la rangée : « suivant » est éteint, « précédent » actif et revient d'une carte", () => {
    const rail = mountRail(renderSection(4))

    rail.scrollBy(MAX_SCROLL)

    expect(nextButton()).toBeDisabled()
    expect(previousButton()).toBeEnabled()

    fireEvent.click(previousButton())
    // De 587 à la carte d'avant : la 2ᵉ (320), pas la 3ᵉ (640, au-delà).
    expect(rail.scrollTo).toHaveBeenLastCalledWith({
      left: CARD_STEP,
      behavior: "smooth",
    })
  })

  test("revenir à la première carte : « précédent » s'éteint de nouveau", () => {
    const rail = mountRail(renderSection(4))

    rail.scrollBy(CARD_STEP)
    expect(previousButton()).toBeEnabled()
    expect(nextButton()).toBeEnabled()

    fireEvent.click(previousButton())
    expect(rail.scrollTo).toHaveBeenLastCalledWith({
      left: 0,
      behavior: "smooth",
    })
    rail.scrollBy(0)
    expect(previousButton()).toBeDisabled()
  })

  test("un défilement au doigt met à jour les flèches", () => {
    const rail = mountRail(renderSection(3))
    expect(previousButton()).toBeDisabled()

    rail.scrollBy(150)
    expect(previousButton()).toBeEnabled()
    expect(nextButton()).toBeEnabled()

    rail.scrollBy(MAX_SCROLL - 1)
    // Le navigateur arrondit : à un pixel du bout, c'est le bout.
    expect(nextButton()).toBeDisabled()
  })

  test("sous `prefers-reduced-motion`, le défilement est immédiat, sans animation", () => {
    vi.mocked(useReducedMotion).mockReturnValue(true)
    const rail = mountRail(renderSection(4))

    fireEvent.click(nextButton())

    expect(rail.scrollTo).toHaveBeenCalledWith({
      left: CARD_STEP,
      behavior: "auto",
    })
  })
})
