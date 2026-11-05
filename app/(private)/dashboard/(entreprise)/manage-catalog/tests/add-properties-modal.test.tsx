import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { GALLERY } from "@/constants/gallery"
import type { GalleryOptions } from "@/features/gallery/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { AddPropertiesModal } from "../components/modal/add-properties-modal"
import { fetchGalleryOptionsApi } from "../services/gallery.api"
import type { GalleryDraft } from "../types/gallery"

vi.mock("../services/gallery.api", () => ({
  fetchManagedGalleryApi: vi.fn(),
  fetchGalleryOptionsApi: vi.fn(),
  publishGalleryApi: vi.fn(),
}))

const fetchOptions = vi.mocked(fetchGalleryOptionsApi)

const option = (id: string, name: string, categoryId: string) => ({
  id,
  name,
  categoryId,
  isAvailable: true,
  coverUrl: null,
})

const OPTIONS: GalleryOptions = {
  categories: [
    { id: "villas", name: "Villas & Domaines" },
    { id: "lofts", name: "Lofts" },
    { id: "maisons", name: "Maisons de ville" },
    { id: "garages", name: "Garages" },
  ],
  properties: [
    option("aurore", "Villa Aurore", "villas"),
    option("atelier", "Loft Atelier", "lofts"),
    option("clairval", "Maison Clairval", "villas"),
    option("perrine", "Maison Perrine", "garages"),
  ],
}

const draftOf = (id: string, name: string): GalleryDraft => [
  { id, name, isVisible: true, properties: [] },
]

// Ouvre la fenêtre par la fenêtre unique de l'application, comme la page.
function Opener({
  categoryId,
  draft,
  categoryFilter,
}: {
  categoryId: string
  draft: GalleryDraft
  categoryFilter?: boolean
}) {
  const { open } = useModalController()
  return (
    <button
      type="button"
      onClick={() =>
        open({
          components: (
            <AddPropertiesModal
              categoryId={categoryId}
              draft={draft}
              onAdd={() => {}}
              categoryFilter={categoryFilter}
            />
          ),
          size: "lg",
        })
      }
    >
      Ouvrir
    </button>
  )
}

// Ouvre la fenêtre et attend qu'un texte y soit affiché (un bien, ou l'état vide).
async function openModal(
  props: Parameters<typeof Opener>[0],
  ready = "Maison Clairval"
) {
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: false, gcTime: 0 } },
        })
      }
    >
      <ModalProvider>
        <Opener {...props} />
      </ModalProvider>
    </QueryClientProvider>
  )
  fireEvent.click(screen.getByRole("button", { name: "Ouvrir" }))
  const dialog = await screen.findByRole("dialog")
  await within(dialog).findByText(ready)
  return dialog
}

// Les listes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Choisit une catégorie dans le filtre (sa liste s'ouvre hors de la fenêtre).
async function pickFilter(dialog: HTMLElement, label: string) {
  click(
    within(dialog).getByRole("combobox", {
      name: GALLERY.addProperties.categoryFilter,
    })
  )
  click(await screen.findByRole("option", { name: label }))
}

const cardNames = (dialog: HTMLElement) =>
  within(dialog)
    .getAllByRole("checkbox")
    .map((card) => card.getAttribute("aria-label"))

beforeEach(() => {
  fetchOptions.mockResolvedValue(structuredClone(OPTIONS))
})
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

describe("fenêtre « Ajouter des biens », filtre par catégorie de bien masqué (réglage par défaut)", () => {
  test("pas de filtre : seulement les biens en ligne de la catégorie, sans message de repli", async () => {
    const dialog = await openModal({
      categoryId: "villas",
      draft: draftOf("villas", "Villas & Domaines"),
    })

    expect(
      within(dialog).queryByRole("combobox", {
        name: GALLERY.addProperties.categoryFilter,
      })
    ).not.toBeInTheDocument()
    expect(cardNames(dialog)).toEqual([
      GALLERY.addProperties.cardLabel("Villa Aurore"),
      GALLERY.addProperties.cardLabel("Maison Clairval"),
    ])
    expect(
      within(dialog).getByText(
        GALLERY.addProperties.inCategory(2, "Villas & Domaines")
      )
    ).toBeInTheDocument()
    expect(
      within(dialog).queryByText(
        GALLERY.addProperties.noneInCategory("Villas & Domaines")
      )
    ).not.toBeInTheDocument()
  })

  test("une catégorie sans bien en ligne affiche l'état vide, pas tous les biens", async () => {
    const dialog = await openModal(
      {
        categoryId: "maisons",
        draft: draftOf("maisons", "Maisons de ville"),
      },
      GALLERY.addProperties.emptyCategory.title("Maisons de ville")
    )

    expect(
      within(dialog).getByText(GALLERY.addProperties.emptyCategory.description)
    ).toBeInTheDocument()
    expect(within(dialog).queryAllByRole("checkbox")).toHaveLength(0)
  })
})

describe("fenêtre « Ajouter des biens », filtre par catégorie de bien allumé", () => {
  test("elle s'ouvre sur les biens en ligne de la catégorie, et « Toutes catégories » les montre tous", async () => {
    const dialog = await openModal({
      categoryId: "villas",
      draft: draftOf("villas", "Villas & Domaines"),
      categoryFilter: true,
    })

    // « Villas & Domaines » : ses deux biens en ligne, pas ceux des autres catégories.
    expect(cardNames(dialog)).toEqual([
      GALLERY.addProperties.cardLabel("Villa Aurore"),
      GALLERY.addProperties.cardLabel("Maison Clairval"),
    ])
    expect(
      within(dialog).getByRole("combobox", {
        name: GALLERY.addProperties.categoryFilter,
      })
    ).toHaveTextContent("Villas & Domaines")
    expect(
      within(dialog).getByText(GALLERY.addProperties.matching(2))
    ).toBeInTheDocument()
    expect(
      within(dialog).queryByText(
        GALLERY.addProperties.noneInCategory("Villas & Domaines")
      )
    ).not.toBeInTheDocument()

    await pickFilter(dialog, GALLERY.addProperties.allCategories)
    expect(await within(dialog).findByText("Loft Atelier")).toBeInTheDocument()
    expect(cardNames(dialog)).toHaveLength(4)
  })

  test("une catégorie sans bien en ligne propose tous les biens et le dit", async () => {
    const dialog = await openModal({
      categoryId: "maisons",
      draft: draftOf("maisons", "Maisons de ville"),
      categoryFilter: true,
    })

    expect(cardNames(dialog)).toHaveLength(4)
    expect(
      within(dialog).getByText(GALLERY.addProperties.total(4))
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        GALLERY.addProperties.noneInCategory("Maisons de ville")
      )
    ).toBeInTheDocument()

    // Le filtre touché, le message disparaît.
    await pickFilter(dialog, "Lofts")
    await waitFor(() => expect(cardNames(dialog)).toHaveLength(1))
    expect(
      within(dialog).queryByText(
        GALLERY.addProperties.noneInCategory("Maisons de ville")
      )
    ).not.toBeInTheDocument()
  })
})
