import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { createSwapy } from "swapy"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { FEATURED_PROPERTY } from "@/constants/featured-property"
import type {
  FeaturedPropertyOption,
  FeaturedPropertyOptions,
  ManagedFeaturedProperties,
  ManagedFeaturedProperty,
} from "@/features/featured-properties/dto/schema"

import { FeaturedPropertiesPageClient } from "../components/featured-properties-page-client"
import {
  fetchFeaturedPropertyOptionsApi,
  fetchManagedFeaturedPropertiesApi,
  publishFeaturedPropertiesApi,
} from "../services/featured-properties.api"

vi.mock("../services/featured-properties.api", () => ({
  fetchManagedFeaturedPropertiesApi: vi.fn(),
  fetchFeaturedPropertyOptionsApi: vi.fn(),
  publishFeaturedPropertiesApi: vi.fn(),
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

const fetchSaved = vi.mocked(fetchManagedFeaturedPropertiesApi)
const fetchOptions = vi.mocked(fetchFeaturedPropertyOptionsApi)
const publishApi = vi.mocked(publishFeaturedPropertiesApi)

const text = FEATURED_PROPERTY

const CARD = {
  tagline: "Accroche.",
  address: null,
  isFurnished: false,
  chestType: "none" as const,
  chestCapacity: 0,
}

const placed = (
  id: string,
  changes: Partial<ManagedFeaturedProperty> = {}
): ManagedFeaturedProperty => ({
  ...CARD,
  id,
  name: `Placé ${id}`,
  coverUrl: `/api/v1/media?key=${id}`,
  isOnline: true,
  isAvailable: true,
  ...changes,
})

const option = (
  id: string,
  changes: Partial<FeaturedPropertyOption> = {}
): FeaturedPropertyOption => ({
  ...CARD,
  id,
  name: `Choix ${id}`,
  coverUrl: `/api/v1/media?key=${id}`,
  typeId: "maison",
  categoryId: "villas",
  isAvailable: true,
  ...changes,
})

const OPTIONS: FeaturedPropertyOptions = {
  categories: [{ id: "villas", name: "Villas" }],
  types: [{ id: "maison", name: "Maison" }],
  properties: [
    option("a", { name: "Placé a" }),
    option("b"),
    option("sans-photo", { coverUrl: null }),
  ],
}

function renderPage(
  saved: ManagedFeaturedProperties,
  { canUpdate = true } = {}
) {
  fetchSaved.mockResolvedValue(saved)
  fetchOptions.mockResolvedValue(OPTIONS)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <FeaturedPropertiesPageClient abilities={{ canUpdate }} />
    </QueryClientProvider>
  )
}

const orderList = () =>
  screen.findByRole("list", { name: text.order.listLabel })
const choice = (name: string) =>
  screen.findByRole("checkbox", { name: text.picker.cardLabel(name) })
const publishButton = () =>
  screen.findByRole("button", { name: text.publish.submit })
const orderNames = async () =>
  within(await orderList())
    .getAllByRole("listitem")
    .map((row) => row.querySelector("span.truncate")?.textContent)

beforeEach(() => vi.clearAllMocks())
afterEach(cleanup)

describe("lecture", () => {
  test("montre les biens placés dans l'ordre, le premier en grande carte", async () => {
    renderPage([placed("a"), placed("b")])

    expect(await orderNames()).toEqual(["Placé a", "Placé b"])
    const [first, second] = within(await orderList()).getAllByRole("listitem")
    expect(within(first).getByText(text.order.hero)).toBeInTheDocument()
    expect(within(second).getByText(text.order.thumbnail)).toBeInTheDocument()
  })

  test("le premier hors ligne : il garde sa ligne, le suivant prend la grande carte", async () => {
    renderPage([placed("a", { isOnline: false }), placed("b")])

    const [first, second] = within(await orderList()).getAllByRole("listitem")
    expect(within(first).getByText(text.order.hidden)).toBeInTheDocument()
    expect(within(second).getByText(text.order.hero)).toBeInTheDocument()
    expect(
      screen.getByRole("img", {
        name: text.preview.label(["Placé b"]),
      })
    ).toBeInTheDocument()
  })

  test("sans le droit de modifier, ni liste de choix ni « Publier »", async () => {
    renderPage([placed("a")], { canUpdate: false })

    await orderList()
    expect(
      screen.queryByRole("button", { name: text.publish.submit })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("list", { name: text.picker.gridLabel })
    ).not.toBeInTheDocument()
    expect(fetchOptions).not.toHaveBeenCalled()
  })
})

describe("liste de choix", () => {
  test("un bien sans photo est grisé et non sélectionnable", async () => {
    renderPage([])

    const card = await choice("Choix sans-photo")
    expect(card).toBeDisabled()
    expect(within(card).getByText(text.picker.withoutPhoto)).toBeInTheDocument()
  })

  test("cliquer une carte l'ajoute à la suite, recliquer la retire", async () => {
    renderPage([placed("a")])

    fireEvent.click(await choice("Choix b"))
    expect(await orderNames()).toEqual(["Placé a", "Choix b"])

    fireEvent.click(await choice("Choix b"))
    expect(await orderNames()).toEqual(["Placé a"])
  })

  test("à cinq biens, une carte libre s'éteint", async () => {
    renderPage(["1", "2", "3", "4", "5"].map((id) => placed(id)))

    expect(await choice("Choix b")).toBeDisabled()
  })

  test("le filtre par type vient des types visibles", async () => {
    renderPage([])

    await choice("Choix b")
    expect(
      screen.getByRole("combobox", { name: text.picker.typeFilter })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: text.picker.categoryFilter })
    ).toBeInTheDocument()
  })
})

describe("ordre", () => {
  // Swapy n'est créé qu'une fois, au montage : sans sa liste à ce moment-là, plus aucun glissement ne marcherait.
  test("sans bien placé, Swapy est tout de même créé sur la liste", async () => {
    renderPage([])

    await screen.findByText(text.order.empty)
    expect(createSwapy).toHaveBeenCalledTimes(1)
    expect(vi.mocked(createSwapy).mock.calls[0][0]).toHaveAttribute(
      "aria-label",
      text.order.listLabel
    )
  })

  test("les flèches déplacent le bien et disent sa position", async () => {
    renderPage([placed("a"), placed("b")])

    fireEvent.click(
      await screen.findByRole("button", {
        name: text.order.moveUp("Placé b"),
      })
    )

    expect(await orderNames()).toEqual(["Placé b", "Placé a"])
    expect(screen.getByText(text.order.moved("Placé b", 1))).toBeInTheDocument()
  })

  test("la croix retire le bien : le suivant monte", async () => {
    renderPage([placed("a"), placed("b")])

    fireEvent.click(
      await screen.findByRole("button", {
        name: text.order.remove("Placé a"),
      })
    )

    expect(await orderNames()).toEqual(["Placé b"])
  })
})

describe("publication", () => {
  test("il n'y a pas de bouton « Réinitialiser »", async () => {
    renderPage([placed("a")])

    await publishButton()
    expect(
      screen.queryByRole("button", { name: /réinitialiser|annuler/i })
    ).not.toBeInTheDocument()
  })

  test("« Publier » reste éteint tant que rien ne change, et revenir en arrière l'éteint", async () => {
    renderPage([placed("a")])

    expect(await publishButton()).toBeDisabled()
    fireEvent.click(await choice("Choix b"))
    expect(await publishButton()).toBeEnabled()
    fireEvent.click(await choice("Choix b"))
    expect(await publishButton()).toBeDisabled()
  })

  test("envoie la liste dans l'ordre, puis le brouillon s'efface", async () => {
    const saved = [placed("a"), placed("b", { name: "Choix b" })]
    publishApi.mockResolvedValue(saved)
    renderPage([placed("a")])

    fireEvent.click(await choice("Choix b"))
    fireEvent.click(await publishButton())

    await waitFor(() =>
      expect(publishApi).toHaveBeenCalledWith({ propertyIds: ["a", "b"] })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: text.success.publish,
      })
    )
    expect(await publishButton()).toBeDisabled()
    expect(screen.getByText(text.publish.clean)).toBeInTheDocument()
  })

  test("un refus garde le brouillon", async () => {
    publishApi.mockRejectedValue(new Error("refus"))
    renderPage([placed("a")])

    fireEvent.click(await choice("Choix b"))
    fireEvent.click(await publishButton())

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(await orderNames()).toEqual(["Placé a", "Choix b"])
    expect(screen.getByText(text.publish.dirty)).toBeInTheDocument()
  })
})
