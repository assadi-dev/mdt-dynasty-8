import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { DECORATOR } from "@/constants/decorator"
import { MODAL } from "@/constants/modal"
import { NotFound } from "@/core/http/http-errors"
import type { Decorator, DecoratorWork } from "@/features/decorators/dto/schema"

import { DecoratorsPageClient } from "../components/decorators-page-client"
import {
  fetchDecoratorCollectionApi,
  fetchDecoratorWorksApi,
} from "../services/decorators.api"
import type { DecoratorAbilities } from "../types/decorator"

vi.mock("../services/decorators.api", () => ({
  fetchDecoratorCollectionApi: vi.fn(),
  fetchDecoratorWorksApi: vi.fn(),
}))

// La visionneuse de `react-photo-view` : une fenêtre qui s'ouvre et se ferme, comme la vraie.
vi.mock("react-photo-view", () => ({
  PhotoSlider: ({
    visible,
    images,
    index,
  }: {
    visible: boolean
    images: { key: string; src: string }[]
    index: number
  }) =>
    visible ? (
      <div aria-label="Visionneuse" data-src={images[index]?.src} />
    ) : null,
}))

// La lecture de la couleur dominante demande un vrai canevas, que jsdom n'a pas.
const readColor = vi.hoisted(() => vi.fn())
vi.mock("fast-average-color", () => ({
  FastAverageColor: class {
    getColorAsync = readColor
    destroy() {}
  },
}))

const fetchCollection = vi.mocked(fetchDecoratorCollectionApi)
const fetchWorks = vi.mocked(fetchDecoratorWorksApi)

const ALL: DecoratorAbilities = {
  canCreate: true,
  canUpdate: true,
  canUpdatePhoto: true,
  canDelete: true,
  canViewWorks: true,
  // La lecture seule ; la gestion a son fichier (`decorator-works-manage.test.tsx`).
  canUpdateWorks: false,
}

const ROSE: Decorator = {
  id: "d1",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "555-2901",
  email: "rosedebellombr@mail.fb",
  experience: "Amateur",
  averageCreationTime: "Quelques heures / Jours",
  decorationType: "Méditerranéen chaleureux",
  photoId: "photo",
  photoUrl: "/api/v1/media?key=photos/decorators/1.jpg",
  worksCount: 2,
  createdAt: new Date("2026-10-28T10:00:00Z"),
  updatedAt: new Date("2026-10-28T10:00:00Z"),
}

const work = (position: number): DecoratorWork => ({
  id: `m${position}`,
  name: `${position}.jpg`,
  position,
  url: `/api/v1/media?key=photos/decorators/works/${position}.jpg`,
})

const page = (items: Decorator[]) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 15,
  pageCount: 1,
})

function renderPage(abilities = ALL) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter hasMemory>
        <ModalProvider>
          <DecoratorsPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
}

// Ouvre la fiche depuis la colonne « Réalisations ».
async function openSheet(count = 2) {
  const trigger = await screen.findByRole("button", {
    name: DECORATOR.works.open(count, "Rose De Bellombre"),
  })
  fireEvent.click(trigger)
  return screen.findByRole("dialog", { name: "Rose De Bellombre" })
}

// L'image de fond de l'affiche.
const backdrop = (dialog: HTMLElement) =>
  dialog.querySelector('[data-slot="works-backdrop"] > img')

const color = (dialog: HTMLElement) =>
  dialog.querySelector('[data-slot="works-color"]')

const tiles = (dialog: HTMLElement) =>
  within(dialog).findAllByRole("button", { name: /^Voir la réalisation/ })

beforeEach(() => {
  vi.resetAllMocks()
  readColor.mockResolvedValue({ hex: "#3a6b47" })
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  })
  fetchCollection.mockResolvedValue(page([ROSE]))
  fetchWorks.mockResolvedValue([work(1), work(2)])
})

afterEach(cleanup)

describe("la colonne « Réalisations »", () => {
  test("est la deuxième, avec le nombre d'images sur le bouton, sans rien lire", async () => {
    renderPage()
    const table = await screen.findByRole("table", {
      name: DECORATOR.table.label,
    })
    await within(table).findByText("Rose De Bellombre")

    const headers = within(table)
      .getAllByRole("columnheader")
      .map((header) => header.textContent)
    expect(headers.indexOf(DECORATOR.column.works)).toBe(
      headers.indexOf(DECORATOR.column.decorator) + 1
    )
    expect(
      within(table).getByRole("button", {
        name: "Voir les 2 réalisations de Rose De Bellombre",
      })
    ).toHaveTextContent("2")
    expect(fetchWorks).not.toHaveBeenCalled()
  })

  test("n'existe pas sans le droit de voir les réalisations", async () => {
    renderPage({ ...ALL, canViewWorks: false })
    const table = await screen.findByRole("table", {
      name: DECORATOR.table.label,
    })
    await within(table).findByText("Rose De Bellombre")
    expect(
      within(table).queryByRole("columnheader", {
        name: DECORATOR.column.works,
      })
    ).not.toBeInTheDocument()
    expect(
      within(table).queryByRole("button", { name: /réalisation/ })
    ).not.toBeInTheDocument()
  })
})

describe("la fiche d'un décorateur", () => {
  test("montre sa photo, son nom, son type de décoration et ses images dans l'ordre", async () => {
    renderPage()
    const dialog = await openSheet()

    expect(
      within(dialog).getByRole("img", { name: "Photo de Rose De Bellombre" })
    ).toHaveAttribute("src", ROSE.photoUrl)
    expect(dialog).toHaveAccessibleDescription("Méditerranéen chaleureux")
    expect(within(dialog).getByText("Amateur")).toBeInTheDocument()
    expect(
      within(dialog).getByText("Quelques heures / Jours")
    ).toBeInTheDocument()

    const buttons = await tiles(dialog)
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Voir la réalisation 1 sur 2",
      "Voir la réalisation 2 sur 2",
    ])
    expect(fetchWorks).toHaveBeenCalledWith("d1", expect.anything())
    // La première image sert de fond à l'affiche.
    expect(backdrop(dialog)).toHaveAttribute("src", work(1).url)
  })

  test("un clic ouvre l'image en grand ; Échap ne ferme qu'elle, pas la fiche", async () => {
    renderPage()
    const dialog = await openSheet()
    fireEvent.click((await tiles(dialog))[1])

    const viewer = await screen.findByLabelText("Visionneuse")
    expect(viewer).toHaveAttribute("data-src", work(2).url)

    fireEvent.keyDown(document.activeElement ?? window, { key: "Escape" })
    await waitFor(() =>
      expect(screen.queryByLabelText("Visionneuse")).not.toBeInTheDocument()
    )
    expect(dialog).toBeInTheDocument()
  })

  // La fenêtre (Base UI) arrête les flèches : elles doivent quand même arriver à la visionneuse, sur `window`.
  test("les flèches du clavier parviennent à la visionneuse", async () => {
    renderPage()
    const dialog = await openSheet()
    const [first] = await tiles(dialog)
    fireEvent.click(first)
    await screen.findByLabelText("Visionneuse")

    // Comme `react-photo-view`, qui écoute `keydown` sur `window`.
    const received: string[] = []
    const listen = (event: KeyboardEvent) => {
      if (!(event.target instanceof Node)) received.push(event.key)
    }
    window.addEventListener("keydown", listen)
    fireEvent.keyDown(first, { key: "ArrowRight" })
    fireEvent.keyDown(first, { key: "ArrowLeft" })
    window.removeEventListener("keydown", listen)

    expect(received).toEqual(["ArrowRight", "ArrowLeft"])
  })

  test("un clic à côté ne la ferme pas", async () => {
    renderPage()
    const dialog = await openSheet()

    // Le fond de la fenêtre doit exister : sinon le test ne prouverait rien.
    const overlay = document.querySelector('[data-slot="dialog-overlay"]')!
    expect(overlay).not.toBeNull()
    fireEvent.pointerDown(overlay)
    fireEvent.mouseDown(overlay)
    fireEvent.pointerUp(overlay)
    fireEvent.mouseUp(overlay)
    fireEvent.click(overlay)

    expect(screen.getByRole("dialog")).toBe(dialog)
  })

  test("se ferme par sa croix", async () => {
    renderPage()
    const dialog = await openSheet()
    fireEvent.click(
      within(dialog).getByRole("button", { name: MODAL.button.close })
    )
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
  })

  test("sans réalisation : un message, et la couleur dominante de sa photo en haut", async () => {
    fetchCollection.mockResolvedValue(page([{ ...ROSE, worksCount: 0 }]))
    fetchWorks.mockResolvedValue([])
    renderPage()
    const dialog = await openSheet(0)

    expect(
      await within(dialog).findByText(DECORATOR.works.empty.title)
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(color(dialog)).toHaveStyle({ backgroundColor: "#3a6b47" })
    )
    expect(readColor).toHaveBeenCalledWith(
      ROSE.photoUrl,
      expect.objectContaining({ algorithm: "dominant" })
    )
    expect(backdrop(dialog)).toBeNull()
  })

  test("une photo illisible : la fiche reste sans couleur", async () => {
    readColor.mockRejectedValue(new Error("illisible"))
    fetchCollection.mockResolvedValue(page([{ ...ROSE, worksCount: 0 }]))
    fetchWorks.mockResolvedValue([])
    renderPage()
    const dialog = await openSheet(0)

    await within(dialog).findByText(DECORATOR.works.empty.title)
    await waitFor(() => expect(readColor).toHaveBeenCalled())
    expect(color(dialog)).toBeNull()
  })

  test("sans photo ni type de décoration : les initiales, sans image de remplacement", async () => {
    fetchCollection.mockResolvedValue(
      page([
        {
          ...ROSE,
          photoId: null,
          photoUrl: null,
          decorationType: "",
          worksCount: 0,
        },
      ])
    )
    fetchWorks.mockResolvedValue([])
    renderPage()
    const dialog = await openSheet(0)

    expect(within(dialog).getByText("RD")).toBeInTheDocument()
    await within(dialog).findByText(DECORATOR.works.empty.title)
    expect(within(dialog).queryByRole("img")).not.toBeInTheDocument()
    expect(backdrop(dialog)).not.toBeInTheDocument()
  })

  test("pendant le chargement : des cases grises", async () => {
    fetchWorks.mockReturnValue(new Promise(() => {}))
    renderPage()
    const dialog = await openSheet()
    expect(
      within(dialog).getByRole("status", { name: DECORATOR.works.loading })
        .children
    ).toHaveLength(2)
  })

  test("un échec de lecture : « Réessayer » relit", async () => {
    fetchWorks.mockRejectedValueOnce(new Error("boom"))
    renderPage()
    const dialog = await openSheet()

    expect(
      await within(dialog).findByText(DECORATOR.works.error)
    ).toBeInTheDocument()
    fireEvent.click(
      within(dialog).getByRole("button", { name: DECORATOR.works.retry })
    )
    expect(await tiles(dialog)).toHaveLength(2)
    expect(fetchWorks).toHaveBeenCalledTimes(2)
  })

  test("un décorateur supprimé entre-temps : « introuvable », sans « Réessayer »", async () => {
    fetchWorks.mockRejectedValue(new NotFound("Décorateur introuvable."))
    renderPage()
    const dialog = await openSheet()

    expect(
      await within(dialog).findByText(DECORATOR.detail.notFound)
    ).toBeInTheDocument()
    expect(
      within(dialog).queryByRole("button", { name: DECORATOR.works.retry })
    ).not.toBeInTheDocument()
  })
})
