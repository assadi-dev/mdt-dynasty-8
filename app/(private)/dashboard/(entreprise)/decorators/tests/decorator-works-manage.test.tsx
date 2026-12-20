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
import { LIST } from "@/constants/list"
import { MODAL } from "@/constants/modal"
import { SAVE_BUTTON } from "@/constants/save-button"
import type { Decorator, DecoratorWork } from "@/features/decorators/dto/schema"
import { toast } from "@/lib/toaster"

import { DecoratorsPageClient } from "../components/decorators-page-client"
import {
  fetchDecoratorCollectionApi,
  fetchDecoratorWorksApi,
  replaceDecoratorWorksApi,
  uploadDecoratorWorksApi,
} from "../services/decorators.api"
import type { DecoratorAbilities } from "../types/decorator"

vi.mock("../services/decorators.api", () => ({
  fetchDecoratorCollectionApi: vi.fn(),
  fetchDecoratorWorksApi: vi.fn(),
  replaceDecoratorWorksApi: vi.fn(),
  uploadDecoratorWorksApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
// L'attente du bouton « Enregistrer ».
vi.mock("@/lib/delay", () => ({ wait: async () => true }))
// Swapy lit les positions de la page, absentes de jsdom.
vi.mock("swapy", () => ({
  createSwapy: () => ({
    onSwapStart: vi.fn(),
    onSwap: vi.fn(),
    onSwapEnd: vi.fn(),
    enable: vi.fn(),
    update: vi.fn(),
    destroy: vi.fn(),
  }),
}))
vi.mock("fast-average-color", () => ({
  FastAverageColor: class {
    getColorAsync = async () => ({ hex: "#3a6b47" })
    destroy() {}
  },
}))

const fetchCollection = vi.mocked(fetchDecoratorCollectionApi)
const fetchWorks = vi.mocked(fetchDecoratorWorksApi)
const replaceWorks = vi.mocked(replaceDecoratorWorksApi)
const uploadWorks = vi.mocked(uploadDecoratorWorksApi)

const T = DECORATOR.works.manage
const NAME = "Rose De Bellombre"

const EDITOR: DecoratorAbilities = {
  canCreate: true,
  canUpdate: true,
  canUpdatePhoto: true,
  canDelete: true,
  canViewWorks: true,
  canUpdateWorks: true,
}

const ROSE: Decorator = {
  id: "d1",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "555-2901",
  email: "rose@mail.fb",
  experience: "Amateur",
  averageCreationTime: "",
  decorationType: "Méditerranéen",
  photoId: null,
  photoUrl: null,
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

function renderPage(abilities = EDITOR) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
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

async function openSheet(label = DECORATOR.works.open(2, NAME)) {
  fireEvent.click(await screen.findByRole("button", { name: label }))
  return screen.findByRole("dialog", { name: NAME })
}

async function openManage() {
  const sheet = await openSheet()
  fireEvent.click(await within(sheet).findByRole("button", { name: T.open }))
  const dialog = await screen.findByRole("dialog", { name: T.title })
  await within(dialog).findByRole("group", { name: /^Image 1 sur/ })
  return dialog
}

const save = (dialog: HTMLElement) =>
  within(dialog).getByRole("button", { name: SAVE_BUTTON.label })

const tiles = (dialog: HTMLElement) =>
  within(dialog)
    .queryAllByRole("group", { name: /^Image \d+ sur/ })
    .map((tile) => tile.getAttribute("aria-label"))

const paste = (dialog: HTMLElement, ...names: string[]) =>
  fireEvent.paste(
    within(dialog).getByRole("button", { name: T.photos.dropTitle }),
    {
      clipboardData: {
        files: names.map(
          (name) => new File([name], name, { type: "image/png" })
        ),
      },
    }
  )

let urlCount = 0

beforeEach(() => {
  vi.resetAllMocks()
  urlCount = 0
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: vi.fn(() => `blob:test/${++urlCount}`),
      revokeObjectURL: vi.fn(),
    })
  )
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
  fetchCollection.mockResolvedValue({
    items: [ROSE],
    total: 1,
    page: 1,
    pageSize: 15,
    pageCount: 1,
  })
  fetchWorks.mockResolvedValue([work(1), work(2)])
  replaceWorks.mockResolvedValue([work(2)])
})

afterEach(cleanup)

describe("ouvrir « Gérer les images »", () => {
  test("dans la fenêtre de la fiche, sur une liste relue, rien à enregistrer d'avance", async () => {
    renderPage()
    const dialog = await openManage()

    expect(screen.getAllByRole("dialog")).toHaveLength(1)
    expect(within(dialog).getByText(NAME)).toBeInTheDocument()
    expect(within(dialog).getByText("2 sur 30 images")).toBeInTheDocument()
    expect(tiles(dialog)).toHaveLength(2)
    expect(save(dialog)).toBeDisabled()
    // Le bouton cliqué a disparu avec la fiche : le focus reste dans la fenêtre.
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
    // Lue pour la fiche, puis relue avant de modifier.
    expect(fetchWorks).toHaveBeenCalledTimes(2)
  })

  test("« Annuler » et « Revenir à la fiche » ramènent à la fiche sans rien écrire", async () => {
    renderPage()
    for (const name of [MODAL.button.cancel, T.back]) {
      const dialog =
        screen.queryByRole("dialog") === null
          ? await openManage()
          : await (async () => {
              fireEvent.click(screen.getByRole("button", { name: T.open }))
              return screen.findByRole("dialog", { name: T.title })
            })()
      fireEvent.click(await within(dialog).findByRole("button", { name }))
      await screen.findByRole("dialog", { name: NAME })
    }
    expect(uploadWorks).not.toHaveBeenCalled()
    expect(replaceWorks).not.toHaveBeenCalled()
  })

  test("le menu « ⋮ » ouvre directement l'ajout, avec retour à la fiche", async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole("button", {
        name: `${LIST.table.actionsFor} ${NAME}`,
      })
    )
    fireEvent.click(
      await screen.findByRole("menuitem", {
        name: DECORATOR.rowAction.addWorks,
      })
    )

    const dialog = await screen.findByRole("dialog", { name: T.title })
    await within(dialog).findByRole("group", { name: /^Image 1 sur/ })
    fireEvent.click(within(dialog).getByRole("button", { name: T.back }))
    expect(
      await screen.findByRole("dialog", { name: NAME })
    ).toBeInTheDocument()
  })

  test("la fiche et la gestion ont la même hauteur fixe", async () => {
    const FIXED = "h-[min(760px,calc(100dvh-3rem))]"
    renderPage()
    const dialog = await openManage()
    expect(dialog).toHaveClass(FIXED)
    fireEvent.click(within(dialog).getByRole("button", { name: T.back }))
    expect(dialog).toHaveClass(FIXED)
  })

  // Avec le centrage par translation, la vignette tirée part hors de l'écran (Swapy) : invisible dans jsdom.
  test("la fenêtre de gestion n'est pas centrée par une translation", async () => {
    renderPage()
    const dialog = await openManage()
    expect(dialog).toHaveClass("sm:translate-x-0", "sm:translate-y-0")
  })

  test("un clic à côté ne ferme pas la fenêtre", async () => {
    renderPage()
    const dialog = await openManage()
    const overlay = document.querySelector('[data-slot="dialog-overlay"]')!
    expect(overlay).not.toBeNull()
    fireEvent.pointerDown(overlay)
    fireEvent.mouseDown(overlay)
    fireEvent.pointerUp(overlay)
    fireEvent.mouseUp(overlay)
    fireEvent.click(overlay)
    expect(screen.getByRole("dialog")).toBe(dialog)
  })

  test("sans le droit de modifier : ni bouton dans la fiche, ni ajout dans la colonne", async () => {
    renderPage({ ...EDITOR, canUpdateWorks: false })
    const sheet = await openSheet()
    await within(sheet).findAllByRole("button", {
      name: /^Voir la réalisation/,
    })
    expect(
      within(sheet).queryByRole("button", { name: T.open })
    ).not.toBeInTheDocument()
  })

  test("un décorateur sans image : le bouton d'ajout de la colonne, puis celui de la fiche", async () => {
    fetchCollection.mockResolvedValue({
      items: [{ ...ROSE, worksCount: 0 }],
      total: 1,
      page: 1,
      pageSize: 15,
      pageCount: 1,
    })
    fetchWorks.mockResolvedValue([])
    renderPage()
    const sheet = await openSheet(DECORATOR.works.add(NAME))

    expect(
      await within(sheet).findByText(DECORATOR.works.addFirst.description)
    ).toBeInTheDocument()
    fireEvent.click(
      within(sheet).getByRole("button", {
        name: DECORATOR.works.addFirst.button,
      })
    )
    const dialog = await screen.findByRole("dialog", { name: T.title })
    expect(
      await within(dialog).findByRole("button", { name: T.photos.dropTitle })
    ).toBeInTheDocument()
  })

  test("la liste ne se relit pas : pas de formulaire, « Réessayer »", async () => {
    renderPage()
    const sheet = await openSheet()
    const button = await within(sheet).findByRole("button", { name: T.open })
    fetchWorks.mockRejectedValue(new Error("panne"))
    fireEvent.click(button)
    const dialog = await screen.findByRole("dialog", { name: T.title })

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      DECORATOR.works.error
    )
    expect(
      within(dialog).queryByRole("button", { name: SAVE_BUTTON.label })
    ).not.toBeInTheDocument()

    fetchWorks.mockResolvedValue([work(1)])
    fireEvent.click(
      within(dialog).getByRole("button", { name: DECORATOR.works.retry })
    )
    expect(
      await within(dialog).findByRole("button", { name: SAVE_BUTTON.label })
    ).toBeInTheDocument()
  })
})

describe("enregistrer les réalisations", () => {
  test("un retrait : la liste restante part, sans envoi, et la fiche revient à jour", async () => {
    renderPage()
    const dialog = await openManage()

    fireEvent.click(
      within(dialog).getByRole("button", { name: T.photos.remove("1.jpg") })
    )
    await waitFor(() => expect(tiles(dialog)).toHaveLength(1))
    fireEvent.click(save(dialog))

    const sheet = await screen.findByRole("dialog", { name: NAME })
    expect(replaceWorks).toHaveBeenCalledExactlyOnceWith("d1", {
      mediaIds: ["m2"],
    })
    expect(uploadWorks).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: DECORATOR.success.updateWorks,
    })
    await waitFor(() =>
      expect(
        within(sheet).getAllByRole("button", { name: /^Voir la réalisation/ })
      ).toHaveLength(1)
    )
  })

  test("un ajout : les nouvelles images partent, puis la liste entière dans l'ordre", async () => {
    uploadWorks.mockResolvedValue([{ ok: true, mediaId: "m3" }])
    renderPage()
    const dialog = await openManage()

    paste(dialog, "salon.png")
    await waitFor(() => expect(tiles(dialog)).toHaveLength(3))
    expect(uploadWorks).not.toHaveBeenCalled()
    fireEvent.click(save(dialog))

    await screen.findByRole("dialog", { name: NAME })
    expect(uploadWorks).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ name: "salon.png", url: "blob:test/1" }),
    ])
    expect(replaceWorks).toHaveBeenCalledExactlyOnceWith("d1", {
      mediaIds: ["m1", "m2", "m3"],
    })
  })

  test("un envoi refusé : la fenêtre reste, puis seule l'image manquante repart", async () => {
    uploadWorks
      .mockResolvedValueOnce([
        { ok: true, mediaId: "m3" },
        { ok: false, reason: "Stockage indisponible." },
      ])
      .mockResolvedValueOnce([{ ok: true, mediaId: "m4" }])
    renderPage()
    const dialog = await openManage()

    paste(dialog, "salon.png", "cuisine.png")
    await waitFor(() => expect(tiles(dialog)).toHaveLength(4))
    fireEvent.click(save(dialog))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: DECORATOR.error.updateWorks,
        description: "Stockage indisponible.",
      })
    )
    expect(screen.getByRole("dialog")).toHaveAccessibleName(T.title)
    expect(tiles(dialog)).toHaveLength(4)
    expect(replaceWorks).not.toHaveBeenCalled()

    await waitFor(() => expect(save(dialog)).toBeEnabled())
    fireEvent.click(save(dialog))
    await screen.findByRole("dialog", { name: NAME })
    expect(uploadWorks.mock.calls[1][0]).toEqual([
      expect.objectContaining({ name: "cuisine.png" }),
    ])
    expect(replaceWorks).toHaveBeenCalledExactlyOnceWith("d1", {
      mediaIds: ["m1", "m2", "m3", "m4"],
    })
  })
})
