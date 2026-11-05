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
import type {
  GalleryOptions,
  ManagedGallery,
} from "@/features/gallery/dto/schema"

import { CatalogPageClient } from "../components/catalog-page-client"
import {
  fetchGalleryOptionsApi,
  fetchManagedGalleryApi,
  publishGalleryApi,
} from "../services/gallery.api"
import type { GalleryAbilities } from "../types/gallery"

vi.mock("../services/gallery.api", () => ({
  fetchManagedGalleryApi: vi.fn(),
  fetchGalleryOptionsApi: vi.fn(),
  publishGalleryApi: vi.fn(),
}))

// Swapy lit les positions de la page (absentes de jsdom) : un faux suffit, le glisser-déposer a ses tests dans
// `components/shared/PhotoUploader`.
vi.mock("swapy", () => ({
  createSwapy: vi.fn(() => ({
    onSwapStart: vi.fn(),
    onSwap: vi.fn(),
    onSwapEnd: vi.fn(),
    enable: vi.fn(),
    update: vi.fn(),
    destroy: vi.fn(),
  })),
}))

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock("@/lib/toaster", () => ({ toast }))

const fetchGallery = vi.mocked(fetchManagedGalleryApi)
const fetchOptions = vi.mocked(fetchGalleryOptionsApi)
const publish = vi.mocked(publishGalleryApi)

const EDIT: GalleryAbilities = { canUpdate: true }
const READ_ONLY: GalleryAbilities = { canUpdate: false }

const property = (id: string, name: string, isOnline = true) => ({
  id,
  name,
  isOnline,
  isAvailable: true,
  coverUrl: null,
})

const SAVED: ManagedGallery = [
  {
    id: "villas",
    name: "Villas & Domaines",
    isVisible: true,
    properties: [
      property("aurore", "Villa Aurore"),
      property("celeste", "Villa Céleste"),
      property("vieux", "Vieux Mas", false),
    ],
  },
  {
    id: "lofts",
    name: "Lofts",
    isVisible: true,
    properties: [property("atelier", "Loft Atelier")],
  },
]

const OPTIONS: GalleryOptions = {
  categories: [
    { id: "villas", name: "Villas & Domaines" },
    { id: "lofts", name: "Lofts" },
    { id: "maisons", name: "Maisons de ville" },
  ],
  properties: [
    {
      id: "aurore",
      name: "Villa Aurore",
      categoryId: "villas",
      isAvailable: true,
      coverUrl: null,
    },
    {
      id: "atelier",
      name: "Loft Atelier",
      categoryId: "lofts",
      isAvailable: true,
      coverUrl: null,
    },
    {
      id: "clairval",
      name: "Maison Clairval",
      categoryId: "villas",
      isAvailable: true,
      coverUrl: null,
    },
    {
      id: "perrine",
      name: "Maison Perrine",
      categoryId: null,
      isAvailable: false,
      coverUrl: null,
    },
    {
      id: "belvedere",
      name: "Villa Belvédère",
      categoryId: "villas",
      isAvailable: true,
      coverUrl: null,
    },
  ],
}

// « Maison Clairval » (catégorie de bien « Villas & Domaines ») est aussi placée dans « Lofts » de la galerie.
const SAVED_CLAIRVAL_IN_LOFTS: ManagedGallery = [
  SAVED[0],
  {
    ...SAVED[1],
    properties: [
      property("atelier", "Loft Atelier"),
      property("clairval", "Maison Clairval"),
    ],
  },
]

function renderPage(abilities: GalleryAbilities = EDIT) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <CatalogPageClient abilities={abilities} />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { queryClient }
}

const bar = () => screen.getByRole("region", { name: GALLERY.publish.submit })
const slotNames = () =>
  within(screen.getByRole("group", { name: /^Biens de/ }))
    .getAllByRole("article")
    .map((slot) => slot.getAttribute("aria-label"))
const categoryNames = () =>
  within(screen.getByRole("list", { name: GALLERY.categories.listLabel }))
    .getAllByRole("button", { name: /^(?!Monter|Descendre|Masquer|Afficher)/ })
    .map((button) => button.textContent)

beforeEach(() => {
  fetchGallery.mockResolvedValue(structuredClone(SAVED))
  fetchOptions.mockResolvedValue(structuredClone(OPTIONS))
})
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

describe("chargement", () => {
  test("une erreur de chargement propose de réessayer", async () => {
    fetchGallery.mockRejectedValueOnce(new Error("réseau"))
    renderPage()

    fireEvent.click(await screen.findByRole("button", { name: "Réessayer" }))

    expect(await screen.findByText("Villa Aurore")).toBeInTheDocument()
  })

  test("affiche les catégories dans l'ordre et la première avec ses biens", async () => {
    renderPage()

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Villas & Domaines",
      })
    ).toBeInTheDocument()
    expect(categoryNames().map((name) => name?.replace(/\s+/g, " "))).toEqual([
      "01Villas & Domaines2 / 10 biens".replace("2 /", "3 /"),
      "02Lofts1 / 10 biens",
    ])
    expect(slotNames()).toEqual(["Villa Aurore", "Villa Céleste", "Vieux Mas"])
    expect(screen.getByText("Catégorie 01")).toBeInTheDocument()
    expect(screen.getByText("2 / 5")).toBeInTheDocument()
    expect(screen.getByText("3 / 10")).toBeInTheDocument()
  })

  test("un bien passé hors ligne reste à sa place et se signale", async () => {
    renderPage()
    await screen.findByText("Vieux Mas")

    expect(screen.getByText(GALLERY.editor.offline)).toBeInTheDocument()
  })

  test("la barre de publication dit que la galerie est à jour, et ses boutons sont éteints", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")

    expect(within(bar()).getByText(GALLERY.publish.clean)).toBeInTheDocument()
    expect(
      within(bar()).getByRole("button", { name: GALLERY.publish.submit })
    ).toBeDisabled()
    expect(
      within(bar()).getByRole("button", { name: GALLERY.publish.discard })
    ).toBeDisabled()
  })
})

describe("catégories", () => {
  test("choisir une autre catégorie affiche ses biens", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")

    fireEvent.click(screen.getByRole("button", { name: /Lofts.*biens/ }))

    expect(slotNames()).toEqual(["Loft Atelier"])
    expect(screen.getByText("Catégorie 02")).toBeInTheDocument()
  })

  test("descendre une catégorie change l'ordre, et la barre le dit", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")

    fireEvent.click(
      screen.getByRole("button", {
        name: GALLERY.categories.moveDown("Villas & Domaines"),
      })
    )

    expect(categoryNames()[0]).toContain("Lofts")
    expect(
      within(bar()).getByText("1 modification non publiée")
    ).toBeInTheDocument()
    expect(within(bar()).getByText("Ordre des catégories")).toBeInTheDocument()
  })

  test("les flèches du premier et du dernier sont éteintes", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")

    expect(
      screen.getByRole("button", {
        name: GALLERY.categories.moveUp("Villas & Domaines"),
      })
    ).toBeDisabled()
    expect(
      screen.getByRole("button", { name: GALLERY.categories.moveDown("Lofts") })
    ).toBeDisabled()
  })

  test("l'œil masque la catégorie sur le site", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")
    expect(screen.getByText(GALLERY.editor.visible)).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole("button", {
        name: GALLERY.categories.hide("Villas & Domaines"),
      })
    )

    expect(screen.getByText(GALLERY.editor.hidden)).toBeInTheDocument()
    expect(
      within(bar()).getByText("« Villas & Domaines » masquée")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", {
        name: GALLERY.categories.show("Villas & Domaines"),
      })
    ).toBeInTheDocument()
  })

  test("annuler les modifications rend la galerie enregistrée", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")
    fireEvent.click(
      screen.getByRole("button", {
        name: GALLERY.categories.moveDown("Villas & Domaines"),
      })
    )

    fireEvent.click(
      within(bar()).getByRole("button", { name: GALLERY.publish.discard })
    )

    expect(categoryNames()[0]).toContain("Villas & Domaines")
    expect(within(bar()).getByText(GALLERY.publish.clean)).toBeInTheDocument()
  })

  test("ajouter une catégorie propose celles qui n'y sont pas, et l'affiche en dernier", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")

    fireEvent.click(
      screen.getByRole("button", { name: /Ajouter une catégorie/ })
    )
    const dialog = await screen.findByRole("dialog")
    const choices = await within(dialog).findAllByRole("radio")
    expect(choices.map((choice) => choice.getAttribute("aria-label"))).toEqual([
      "Maisons de ville",
    ])
    // Aucun bien en ligne n'est classé dans cette catégorie.
    expect(choices[0]).toHaveAccessibleDescription(
      GALLERY.addCategory.propertyCount(0)
    )
    expect(
      within(dialog).getByRole("button", { name: GALLERY.addCategory.submit })
    ).toBeDisabled()

    fireEvent.click(choices[0])
    fireEvent.click(
      within(dialog).getByRole("button", { name: GALLERY.addCategory.submit })
    )

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(categoryNames()[2]).toContain("Maisons de ville")
    // La nouvelle catégorie devient celle qu'on remplit.
    expect(
      screen.getByRole("heading", { level: 2, name: "Maisons de ville" })
    ).toBeInTheDocument()
    expect(
      within(bar()).getByText("« Maisons de ville » ajoutée")
    ).toBeInTheDocument()
  })

  test("ajouter une catégorie affiche le nombre de biens en ligne de chacune", async () => {
    fetchOptions.mockResolvedValue({
      categories: [
        { id: "maisons", name: "Maisons de ville" },
        { id: "penthouses", name: "Penthouses" },
        { id: "garages", name: "Garages" },
      ],
      properties: [
        ...["a", "b", "c"].map((id) => ({
          id,
          name: `Penthouse ${id}`,
          categoryId: "penthouses",
          isAvailable: true,
          coverUrl: null,
        })),
        {
          id: "d",
          name: "Maison d",
          categoryId: "maisons",
          isAvailable: true,
          coverUrl: null,
        },
        {
          id: "e",
          name: "Sans catégorie",
          categoryId: null,
          isAvailable: true,
          coverUrl: null,
        },
      ],
    })
    renderPage()
    await screen.findByText("Villa Aurore")

    fireEvent.click(
      screen.getByRole("button", { name: /Ajouter une catégorie/ })
    )
    const dialog = await screen.findByRole("dialog")
    const choice = (name: string) =>
      within(dialog).findByRole("radio", { name })

    expect(await choice("Penthouses")).toHaveAccessibleDescription(
      GALLERY.addCategory.propertyCount(3)
    )
    expect(await choice("Maisons de ville")).toHaveAccessibleDescription(
      GALLERY.addCategory.propertyCount(1)
    )
    // Un bien sans catégorie n'est compté nulle part.
    expect(await choice("Garages")).toHaveAccessibleDescription(
      GALLERY.addCategory.propertyCount(0)
    )
  })

  test("à 5 catégories, le bouton d'ajout est éteint", async () => {
    fetchGallery.mockResolvedValue(
      Array.from({ length: 5 }, (_, index) => ({
        id: `c${index}`,
        name: `Catégorie ${index}`,
        isVisible: true,
        properties: [],
      }))
    )
    renderPage()

    expect(
      await screen.findByRole("button", { name: /Ajouter une catégorie/ })
    ).toBeDisabled()
    expect(screen.getByText(GALLERY.categories.full)).toBeInTheDocument()
  })

  test("retirer la catégorie demande confirmation, puis la sort du brouillon", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")

    fireEvent.click(
      screen.getByRole("button", { name: GALLERY.editor.removeCategory })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByText(
        GALLERY.removeCategory.title("Villas & Domaines")
      )
    ).toBeInTheDocument()
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: GALLERY.removeCategory.submit,
      })
    )

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(categoryNames()).toHaveLength(1)
    expect(
      screen.getByRole("heading", { level: 2, name: "Lofts" })
    ).toBeInTheDocument()
    expect(
      within(bar()).getByText("« Villas & Domaines » retirée")
    ).toBeInTheDocument()
  })
})

describe("biens d'une catégorie", () => {
  test("avancer et reculer un bien", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")

    fireEvent.click(
      screen.getByRole("button", {
        name: GALLERY.editor.moveRight("Villa Aurore"),
      })
    )
    expect(slotNames()).toEqual(["Villa Céleste", "Villa Aurore", "Vieux Mas"])

    fireEvent.click(
      screen.getByRole("button", { name: GALLERY.editor.moveLeft("Vieux Mas") })
    )
    expect(slotNames()).toEqual(["Villa Céleste", "Vieux Mas", "Villa Aurore"])
    expect(
      within(bar()).getByText("Biens de « Villas & Domaines »")
    ).toBeInTheDocument()
  })

  test("retirer un bien le sort de la catégorie", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")

    fireEvent.click(
      screen.getByRole("button", {
        name: GALLERY.editor.remove("Villa Céleste"),
      })
    )

    expect(slotNames()).toEqual(["Villa Aurore", "Vieux Mas"])
    expect(screen.getByText("2 / 10")).toBeInTheDocument()
  })

  test("la prochaine case libre et « Ajouter des biens » ouvrent la même fenêtre", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")
    expect(screen.getByText("Position 4")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /^Ajouter un bien/ }))

    expect(
      await screen.findByRole("dialog", {
        name: GALLERY.addProperties.title("Villas & Domaines"),
      })
    ).toBeInTheDocument()
  })

  test("la fenêtre montre l'état de chaque bien de la catégorie, et ajoute la sélection à la suite, dans l'ordre du choix", async () => {
    fetchGallery.mockResolvedValue(structuredClone(SAVED_CLAIRVAL_IN_LOFTS))
    renderPage()
    await screen.findByText("Villa Aurore")
    fireEvent.click(
      screen.getByRole("button", { name: GALLERY.editor.addProperties })
    )
    const dialog = await screen.findByRole("dialog")
    const card = (name: string) =>
      within(dialog).getByRole("checkbox", {
        name: GALLERY.addProperties.cardLabel(name),
      })

    await within(dialog).findByText("Maison Clairval")
    expect(
      within(dialog).getByText(
        GALLERY.addProperties.inCategory(3, "Villas & Domaines")
      )
    ).toBeInTheDocument()
    // Déjà dans cette catégorie : coché, non sélectionnable.
    expect(card("Villa Aurore")).toBeDisabled()
    expect(card("Villa Aurore")).toBeChecked()
    expect(
      within(card("Villa Aurore")).getByText(GALLERY.addProperties.added)
    ).toBeInTheDocument()
    // Dans une autre catégorie de la galerie : une étiquette, mais sélectionnable.
    expect(
      within(card("Maison Clairval")).getByText("Aussi en 02")
    ).toBeInTheDocument()
    expect(card("Maison Clairval")).toBeEnabled()

    fireEvent.click(card("Villa Belvédère"))
    fireEvent.click(card("Maison Clairval"))

    expect(
      within(card("Villa Belvédère")).getByText("Position 4")
    ).toBeInTheDocument()
    expect(
      within(card("Maison Clairval")).getByText("Position 5")
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(GALLERY.addProperties.selectedCount(2))
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(GALLERY.addProperties.summary(4, 5))
    ).toBeInTheDocument()

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: GALLERY.addProperties.submit(2),
      })
    )

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(slotNames()).toEqual([
      "Villa Aurore",
      "Villa Céleste",
      "Vieux Mas",
      "Villa Belvédère",
      "Maison Clairval",
    ])
    // Le même bien reste aussi dans son autre catégorie.
    fireEvent.click(screen.getByRole("button", { name: /Lofts.*biens/ }))
    expect(slotNames()).toEqual(["Loft Atelier", "Maison Clairval"])
  })

  test("la fenêtre ne propose que les biens en ligne de la catégorie, sans filtre par catégorie de bien", async () => {
    renderPage()
    await screen.findByText("Villa Aurore")
    fireEvent.click(
      screen.getByRole("button", { name: GALLERY.editor.addProperties })
    )
    const dialog = await screen.findByRole("dialog")
    await within(dialog).findByText("Maison Clairval")

    expect(
      within(dialog).queryByRole("combobox", {
        name: GALLERY.addProperties.categoryFilter,
      })
    ).not.toBeInTheDocument()
    // Ni « Loft Atelier » (autre catégorie de bien), ni « Maison Perrine » (sans catégorie).
    expect(
      within(dialog)
        .getAllByRole("checkbox")
        .map((c) => c.getAttribute("aria-label"))
    ).toEqual(
      ["Villa Aurore", "Maison Clairval", "Villa Belvédère"].map(
        GALLERY.addProperties.cardLabel
      )
    )
    expect(
      within(dialog).getByText(
        GALLERY.addProperties.inCategory(3, "Villas & Domaines")
      )
    ).toBeInTheDocument()
  })

  test("une catégorie sans bien en ligne affiche l'état vide", async () => {
    fetchGallery.mockResolvedValue([
      {
        id: "maisons",
        name: "Maisons de ville",
        isVisible: true,
        properties: [],
      },
    ])
    renderPage()
    await screen.findByRole("heading", { level: 2, name: "Maisons de ville" })
    fireEvent.click(
      screen.getByRole("button", { name: GALLERY.editor.addProperties })
    )
    const dialog = await screen.findByRole("dialog")

    expect(
      await within(dialog).findByText(
        GALLERY.addProperties.emptyCategory.title("Maisons de ville")
      )
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(GALLERY.addProperties.emptyCategory.description)
    ).toBeInTheDocument()
    expect(within(dialog).queryAllByRole("checkbox")).toHaveLength(0)
    expect(
      within(dialog).getByText(
        GALLERY.addProperties.inCategory(0, "Maisons de ville")
      )
    ).toBeInTheDocument()
    // Rien n'est à ajouter.
    expect(
      within(dialog).getByRole("button", {
        name: GALLERY.addProperties.submitEmpty,
      })
    ).toBeDisabled()
  })

  test("la fenêtre cherche par nom sans accent, et masque les biens placés ailleurs", async () => {
    fetchGallery.mockResolvedValue(structuredClone(SAVED_CLAIRVAL_IN_LOFTS))
    renderPage()
    await screen.findByText("Villa Aurore")
    fireEvent.click(
      screen.getByRole("button", { name: GALLERY.editor.addProperties })
    )
    const dialog = await screen.findByRole("dialog")
    await within(dialog).findByText("Maison Clairval")

    fireEvent.change(within(dialog).getByRole("searchbox"), {
      target: { value: "belvedere" },
    })
    expect(
      within(dialog)
        .getAllByRole("checkbox")
        .map((c) => c.getAttribute("aria-label"))
    ).toEqual([GALLERY.addProperties.cardLabel("Villa Belvédère")])
    expect(
      within(dialog).getByText(GALLERY.addProperties.matching(1))
    ).toBeInTheDocument()

    // Une recherche sans résultat n'est pas une catégorie vide.
    fireEvent.change(within(dialog).getByRole("searchbox"), {
      target: { value: "zzz" },
    })
    expect(
      within(dialog).getByText(GALLERY.addProperties.empty.title)
    ).toBeInTheDocument()

    fireEvent.change(within(dialog).getByRole("searchbox"), {
      target: { value: "" },
    })
    fireEvent.click(
      within(dialog).getByRole("switch", {
        name: GALLERY.addProperties.hidePlaced,
      })
    )
    // « Maison Clairval » est déjà placée dans « Lofts ».
    expect(
      within(dialog).queryByText("Maison Clairval")
    ).not.toBeInTheDocument()
    expect(within(dialog).getByText("Villa Belvédère")).toBeInTheDocument()
  })

  test("la sélection s'arrête aux places restantes de la catégorie", async () => {
    fetchGallery.mockResolvedValue([
      {
        id: "villas",
        name: "Villas",
        isVisible: true,
        properties: Array.from({ length: 9 }, (_, index) =>
          property(`p${index}`, `Bien ${index}`)
        ),
      },
    ])
    renderPage()
    await screen.findByText("Bien 0")
    fireEvent.click(
      screen.getByRole("button", { name: GALLERY.editor.addProperties })
    )
    const dialog = await screen.findByRole("dialog")
    const card = (name: string) =>
      within(dialog).getByRole("checkbox", {
        name: GALLERY.addProperties.cardLabel(name),
      })
    await within(dialog).findByText("Maison Clairval")

    fireEvent.click(card("Maison Clairval"))

    // Une seule place : les autres cartes s'éteignent.
    expect(card("Villa Aurore")).toBeDisabled()
    expect(card("Villa Belvédère")).toBeDisabled()
    expect(card("Maison Clairval")).toBeEnabled()
    // Une carte choisie se décoche.
    fireEvent.click(card("Maison Clairval"))
    expect(card("Villa Belvédère")).toBeEnabled()
  })

  test("à 10 biens, « Ajouter des biens » est éteint et il n'y a plus de case libre", async () => {
    fetchGallery.mockResolvedValue([
      {
        id: "villas",
        name: "Villas",
        isVisible: true,
        properties: Array.from({ length: 10 }, (_, index) =>
          property(`p${index}`, `Bien ${index}`)
        ),
      },
    ])
    renderPage()
    await screen.findByText("Bien 0")

    expect(
      screen.getByRole("button", { name: GALLERY.editor.addProperties })
    ).toBeDisabled()
    expect(
      screen.queryByRole("button", { name: /^Ajouter un bien/ })
    ).not.toBeInTheDocument()
  })
})

describe("publication", () => {
  test("envoie la galerie entière dans l'ordre, puis revient à « à jour »", async () => {
    const saved = structuredClone(SAVED)
    // Ce que l'API répond : la galerie enregistrée, dans le nouvel ordre.
    publish.mockResolvedValue([saved[1], saved[0]])
    renderPage()
    await screen.findByText("Villa Aurore")
    fireEvent.click(
      screen.getByRole("button", { name: GALLERY.categories.moveUp("Lofts") })
    )
    fireEvent.click(
      screen.getByRole("button", { name: GALLERY.categories.hide("Lofts") })
    )

    fireEvent.click(
      within(bar()).getByRole("button", { name: GALLERY.publish.submit })
    )

    await waitFor(() => expect(publish).toHaveBeenCalledTimes(1))
    expect(publish.mock.calls[0][0]).toEqual({
      categories: [
        { categoryId: "lofts", isVisible: false, propertyIds: ["atelier"] },
        {
          categoryId: "villas",
          isVisible: true,
          propertyIds: ["aurore", "celeste", "vieux"],
        },
      ],
    })
    await waitFor(() =>
      expect(within(bar()).getByText(GALLERY.publish.clean)).toBeInTheDocument()
    )
    expect(toast.success).toHaveBeenCalledWith({
      title: GALLERY.success.publish,
    })
    expect(categoryNames()[0]).toContain("Lofts")
  })

  test("un échec garde le brouillon et le dit", async () => {
    publish.mockRejectedValue(new Error("boum"))
    renderPage()
    await screen.findByText("Villa Aurore")
    fireEvent.click(
      screen.getByRole("button", {
        name: GALLERY.categories.moveDown("Villas & Domaines"),
      })
    )

    fireEvent.click(
      within(bar()).getByRole("button", { name: GALLERY.publish.submit })
    )

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.objectContaining({ title: GALLERY.error.publish })
      )
    )
    expect(
      within(bar()).getByText("1 modification non publiée")
    ).toBeInTheDocument()
    expect(categoryNames()[0]).toContain("Lofts")
  })
})

describe("sans droit de modification", () => {
  test("la page se lit, sans aucun contrôle qui modifie", async () => {
    renderPage(READ_ONLY)
    await screen.findByText("Villa Aurore")

    expect(
      screen.queryByRole("button", { name: /Ajouter une catégorie/ })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: GALLERY.editor.addProperties })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^Ajouter un bien/ })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: GALLERY.editor.removeCategory })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", {
        name: GALLERY.editor.remove("Villa Aurore"),
      })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", {
        name: GALLERY.categories.moveDown("Villas & Domaines"),
      })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("region", { name: GALLERY.publish.submit })
    ).not.toBeInTheDocument()
    // L'œil montre l'état sans pouvoir le changer ; les choix de la page ne sont pas demandés.
    expect(
      screen.getByRole("button", {
        name: GALLERY.categories.hide("Villas & Domaines"),
      })
    ).toBeDisabled()
    expect(fetchOptions).not.toHaveBeenCalled()
  })
})

describe("galerie vide", () => {
  test("invite à ajouter une catégorie", async () => {
    fetchGallery.mockResolvedValue([])
    renderPage()

    expect(
      await screen.findByText(GALLERY.editor.empty.title)
    ).toBeInTheDocument()
    expect(screen.getByText(GALLERY.categories.empty)).toBeInTheDocument()
    expect(screen.getByText("0 / 5")).toBeInTheDocument()
  })
})
