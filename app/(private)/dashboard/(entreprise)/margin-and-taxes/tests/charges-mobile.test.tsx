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
import { CHARGES } from "@/constants/charges"
import { LIST } from "@/constants/list"
import { MARGIN } from "@/constants/margin"
import { TAX } from "@/constants/tax"
import type { TransactionType } from "@/features/transaction-types/dto/schema"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"
import type { Tax } from "@/features/taxes/dto/schema"

import { ChargesPageClient } from "../components/charges-page-client"
import {
  createMarginApi,
  fetchMarginCollectionApi,
} from "../services/margins.api"
import { fetchTaxCollectionApi } from "../services/taxes.api"
import { fetchZoneCollectionApi } from "../services/zones.api"
import type { ChargesAbilities, MarginAbilities } from "../types/charges"

vi.mock("../services/margins.api", () => ({
  fetchMarginCollectionApi: vi.fn(),
  createMarginApi: vi.fn(),
  updateMarginApi: vi.fn(),
  removeMarginApi: vi.fn(),
  removeMarginsApi: vi.fn(),
}))
vi.mock("../services/taxes.api", () => ({
  fetchTaxCollectionApi: vi.fn(),
  createTaxApi: vi.fn(),
  updateTaxApi: vi.fn(),
  removeTaxApi: vi.fn(),
  removeTaxesApi: vi.fn(),
}))

vi.mock("../services/zones.api", () => ({
  fetchZoneCollectionApi: vi.fn(),
  createZoneApi: vi.fn(),
  updateZoneApi: vi.fn(),
  removeZoneApi: vi.fn(),
  removeZonesApi: vi.fn(),
}))

const ALL_RIGHTS: MarginAbilities = {
  canRead: true,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
  canAssignZone: true,
}
const NO_RIGHTS: MarginAbilities = {
  canRead: false,
  canCreate: false,
  canUpdate: false,
  canDelete: false,
  canAssignZone: false,
}
const ALL: ChargesAbilities = {
  margin: ALL_RIGHTS,
  tax: ALL_RIGHTS,
  zone: NO_RIGHTS,
}

const fetchMargins = vi.mocked(fetchMarginCollectionApi)
const fetchTaxes = vi.mocked(fetchTaxCollectionApi)
const fetchZones = vi.mocked(fetchZoneCollectionApi)

const NORD: ZoneWithUsage = {
  id: "zone-nord",
  name: "Nord",
  description: null,
  transactionTypeCount: 1,
  createdAt: new Date("2026-11-01T10:00:00Z"),
  updatedAt: new Date("2026-11-01T10:00:00Z"),
}
const SUD: ZoneWithUsage = {
  ...NORD,
  id: "zone-sud",
  name: "Sud",
  transactionTypeCount: 0,
}
const ZONES = [NORD, SUD]
const createMargin = vi.mocked(createMarginApi)

const margin = (overrides: Partial<TransactionType>): TransactionType => ({
  id: "m1",
  name: "Location Blaine County",
  value: 20,
  operator: "decrease",
  commercialMode: "rental",
  zone: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
  ...overrides,
})
const tax = (overrides: Partial<Tax>): Tax => ({
  id: "t1",
  name: "Taxe de vente",
  type: "percent",
  value: 7,
  description: "Sur chaque vente",
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
  ...overrides,
})

const MARGINS = [
  margin({}),
  margin({ id: "m2", name: "Ventes LS", value: 10, operator: "increase" }),
]
const TAXES = [
  tax({}),
  tax({
    id: "t2",
    name: "Taxe de luxe",
    value: 10,
    description: "Sur les biens d'exception",
  }),
]

const page = <T,>(items: T[], total = items.length) => ({
  items,
  total,
  page: 1,
  pageSize: 15,
  pageCount: 1,
})

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Sous `sm` (40 rem) : `(min-width: 40rem)` ne correspond pas. jsdom n'a pas de `matchMedia`, la page
// y reste donc en vue bureau ; ces tests simulent un téléphone.
function useMobileScreen() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  })
}

function renderPage(searchParams = "", abilities: ChargesAbilities = ALL) {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        <ModalProvider>
          <ChargesPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "" }
}

beforeEach(() => {
  vi.resetAllMocks()
  useMobileScreen()
  fetchMargins.mockImplementation(async (query) =>
    page(query?.pageSize === 1 ? MARGINS.slice(0, 1) : MARGINS, MARGINS.length)
  )
  fetchTaxes.mockImplementation(async (query) =>
    page(query?.pageSize === 1 ? TAXES.slice(0, 1) : TAXES, TAXES.length)
  )
  fetchZones.mockImplementation(async () => page(ZONES))
})

afterEach(() => {
  cleanup()
  // @ts-expect-error — retire le faux `matchMedia` : jsdom n'en a pas.
  delete window.matchMedia
})

// La liste de cartes, une fois ses données arrivées (avant, ce sont des squelettes).
const marginCards = async () => {
  const list = await screen.findByRole("list", {
    name: `${CHARGES.mobile.list} · ${MARGIN.table.label}`,
  })
  await within(list).findByText("Location Blaine County")
  return list
}
const taxCards = async () => {
  const list = await screen.findByRole("list", {
    name: `${CHARGES.mobile.list} · ${TAX.table.label}`,
  })
  await within(list).findByText("Taxe de vente")
  return list
}

describe("vue mobile — Marges", () => {
  test("des cartes remplacent le tableau, avec le sens écrit et le pourcentage signé", async () => {
    renderPage()
    const cards = await marginCards()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()

    const reduction = within(cards)
      .getByText("Location Blaine County")
      .closest("li")!
    expect(
      within(reduction).getByText(MARGIN.operator.decrease)
    ).toBeInTheDocument()
    expect(within(reduction).getByText("− 20 %")).toBeInTheDocument()
    const increase = within(cards).getByText("Ventes LS").closest("li")!
    expect(
      within(increase).getByText(MARGIN.operator.increase)
    ).toBeInTheDocument()
    expect(within(increase).getByText("+ 10 %")).toBeInTheDocument()
    // Plus d'exemple « 400 $ → 320 $ » dans la liste.
    expect(within(cards).queryByText(/→/)).not.toBeInTheDocument()
  })

  test("le compteur dit le nombre de marges, et le tri par défaut est « Récentes »", async () => {
    renderPage()
    await marginCards()
    expect(screen.getByText("2 marges")).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: CHARGES.mobile.sort.label })
    ).toHaveTextContent(CHARGES.mobile.sort.recent)
  })

  test("choisir un tri l'écrit dans l'URL et ramène en page 1", async () => {
    const { lastUrl } = renderPage("?page=2")
    await marginCards()
    press(screen.getByRole("combobox", { name: CHARGES.mobile.sort.label }))
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      CHARGES.mobile.sort.recent,
      CHARGES.mobile.sort.oldest,
      CHARGES.mobile.sort.name,
      CHARGES.mobile.sort.value,
    ])
    press(screen.getByRole("option", { name: CHARGES.mobile.sort.name }))

    await waitFor(() =>
      expect(lastUrl()).toBe("?orderBy=name&orderDirection=asc")
    )
    await waitFor(() =>
      expect(fetchMargins).toHaveBeenLastCalledWith(
        expect.objectContaining({
          page: 1,
          orderBy: "name",
          orderDirection: "asc",
        }),
        expect.anything()
      )
    )
  })

  test("le bouton « Filtres » est à côté de la recherche et réunit le secteur et le sens", async () => {
    const { lastUrl } = renderPage()
    await marginCards()
    fireEvent.click(
      screen.getByRole("button", {
        name: new RegExp(`^${MARGIN.filter.button}`),
      })
    )
    const zones = within(
      await screen.findByRole("group", { name: MARGIN.filter.zone.label })
    )
    fireEvent.click(await zones.findByRole("checkbox", { name: "Nord" }))
    press(screen.getByRole("combobox", { name: MARGIN.filter.operator.label }))
    press(screen.getByRole("option", { name: MARGIN.filter.operator.increase }))
    fireEvent.click(screen.getByRole("button", { name: MARGIN.filter.apply }))
    await waitFor(() => {
      const params = new URLSearchParams(lastUrl())
      expect(params.get("operator")).toBe("increase")
      expect(params.get("zoneIds")).toBe("zone-nord")
    })
  })

  test("la carte d'une marge montre son secteur, et rien sans secteur", async () => {
    fetchMargins.mockResolvedValue(
      page([
        margin({ zone: { id: "zone-nord", name: "Nord" } }),
        margin({ id: "m2", name: "Ventes LS", zone: null }),
      ])
    )
    renderPage()
    const cards = await marginCards()
    const withZone = within(cards)
      .getByText("Location Blaine County")
      .closest("li")!
    expect(within(withZone).getByText("Nord")).toBeInTheDocument()
    const without = within(cards).getByText("Ventes LS").closest("li")!
    expect(within(without).queryByText("Nord")).not.toBeInTheDocument()
  })

  test("toucher une carte la choisit pour le simulateur", async () => {
    renderPage()
    const cards = await marginCards()
    const first = within(cards)
      .getByText("Location Blaine County")
      .closest("li")!
    const second = within(cards).getByText("Ventes LS").closest("li")!
    // La première, tant qu'aucune n'est choisie.
    expect(
      within(first).getByRole("button", { pressed: true })
    ).toBeInTheDocument()

    fireEvent.click(within(second).getAllByRole("button")[0])
    await waitFor(() =>
      expect(
        within(second).getByRole("button", { pressed: true })
      ).toBeInTheDocument()
    )
    const simulator = screen.getByRole("complementary", {
      name: CHARGES.simulator.title,
    })
    expect(
      within(simulator).getByText("400 + (400 × 10) ÷ 100 = 440")
    ).toBeInTheDocument()
  })

  test("le menu « ⋮ » d'une carte : « Affecter à un secteur », « Modifier », puis « Supprimer » en dernier", async () => {
    renderPage()
    const cards = await marginCards()
    fireEvent.click(
      within(cards).getByRole("button", {
        name: `${CHARGES.mobile.actions} Ventes LS`,
      })
    )
    expect(
      (await screen.findAllByRole("menuitem")).map((item) => item.textContent)
    ).toEqual([
      MARGIN.rowAction.assignZone,
      MARGIN.rowAction.edit,
      MARGIN.rowAction.delete,
    ])
  })

  test("pas de cases ni de barre d'actions groupées : la suppression se fait carte par carte", async () => {
    renderPage()
    await marginCards()
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0)
    expect(
      screen.queryByRole("button", { name: LIST.selection.clear })
    ).not.toBeInTheDocument()
  })

  test("le bouton flottant remplace « Ajouter » de la barre d'outils, avec le droit de création", async () => {
    renderPage()
    await marginCards()
    expect(
      screen.getAllByRole("button", { name: MARGIN.button.create })
    ).toHaveLength(1)
    cleanup()

    useMobileScreen()
    renderPage("", {
      margin: { ...ALL_RIGHTS, canCreate: false },
      tax: ALL_RIGHTS,
      zone: NO_RIGHTS,
    })
    await marginCards()
    expect(
      screen.queryByRole("button", { name: MARGIN.button.create })
    ).not.toBeInTheDocument()
  })

  test("aucune marge : l'état vide, sans cartes", async () => {
    fetchMargins.mockResolvedValue(page([]))
    renderPage()
    expect(await screen.findByText(MARGIN.empty.title)).toBeInTheDocument()
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })

  test("un chargement en échec propose de réessayer", async () => {
    fetchMargins.mockRejectedValue(new Error("boom"))
    renderPage()
    expect(await screen.findByRole("alert")).toHaveTextContent(LIST.error.title)
  })
})

describe("vue mobile — formulaire en feuille du bas", () => {
  test("le bouton flottant ouvre la feuille : poignée, sens en contrôle segmenté, pas de cartes", async () => {
    renderPage()
    await marginCards()
    fireEvent.click(screen.getByRole("button", { name: MARGIN.button.create }))

    const sheet = await screen.findByRole("dialog")
    expect(sheet).toHaveClass("max-sm:bottom-0")
    expect(sheet.querySelector("[data-slot='sheet-grabber']")).not.toBeNull()
    expect(within(sheet).getByText(MARGIN.form.createTitle)).toBeInTheDocument()
    // Le sens : deux options radio, aucune cochée.
    const increase = within(sheet).getByRole("radio", {
      name: MARGIN.operator.increase,
    })
    const decrease = within(sheet).getByRole("radio", {
      name: MARGIN.operator.decrease,
    })
    expect(increase).not.toBeChecked()
    expect(decrease).not.toBeChecked()
    // Les phrases d'explication des deux cartes de bureau ne sont pas là.
    expect(
      within(sheet).queryByText(MARGIN.form.increaseHint)
    ).not.toBeInTheDocument()

    // Choisir un sens écrit sa phrase sous le contrôle.
    fireEvent.click(decrease)
    expect(
      await within(sheet).findByText(MARGIN.form.decreaseHint)
    ).toBeInTheDocument()
    expect(decrease).toBeChecked()
  })

  test("les boutons − et + règlent le pourcentage de 0 à 100, l'aperçu suit", async () => {
    createMargin.mockResolvedValue(margin({}))
    renderPage()
    await marginCards()
    fireEvent.click(screen.getByRole("button", { name: MARGIN.button.create }))
    const sheet = await screen.findByRole("dialog")

    fireEvent.click(
      within(sheet).getByRole("radio", { name: MARGIN.operator.decrease })
    )
    const minus = within(sheet).getByRole("button", {
      name: CHARGES.mobile.stepperMinus,
    })
    const plus = within(sheet).getByRole("button", {
      name: CHARGES.mobile.stepperPlus,
    })
    // Vide : « − » part de zéro et ne descend pas plus bas.
    expect(minus).toBeDisabled()

    for (let i = 0; i < 20; i++) fireEvent.click(plus)
    const percent = within(sheet).getByRole("textbox", {
      name: new RegExp(`^${MARGIN.form.value}`),
    })
    expect(percent).toHaveValue("20")
    expect(
      within(sheet).getByText("400 − (400 × 20) ÷ 100 = 320")
    ).toBeInTheDocument()

    fireEvent.click(minus)
    expect(percent).toHaveValue("19")
  })

  test("le bouton + s'arrête à 100", async () => {
    renderPage()
    await marginCards()
    fireEvent.click(screen.getByRole("button", { name: MARGIN.button.create }))
    const sheet = await screen.findByRole("dialog")
    const percent = within(sheet).getByRole("textbox", {
      name: new RegExp(`^${MARGIN.form.value}`),
    })
    fireEvent.change(percent, { target: { value: "100" } })
    expect(
      within(sheet).getByRole("button", { name: CHARGES.mobile.stepperPlus })
    ).toBeDisabled()
  })

  test("la feuille d'une taxe en pourcentage a le même curseur et les mêmes boutons, sans choix de sens", async () => {
    renderPage("?view=taxes")
    await taxCards()
    fireEvent.click(screen.getByRole("button", { name: TAX.button.create }))
    const sheet = await screen.findByRole("dialog")
    expect(within(sheet).queryAllByRole("radio")).toHaveLength(0)
    // Un ajout démarre sur « Fixe » (un montant en dollars, sans boutons − / +) : « Pourcentage » les montre.
    expect(
      within(sheet).queryByRole("button", { name: CHARGES.mobile.stepperPlus })
    ).not.toBeInTheDocument()
    press(within(sheet).getByRole("combobox", { name: /^Type/ }))
    press(screen.getByRole("option", { name: TAX.type.percent }))
    expect(
      await within(sheet).findByRole("button", {
        name: CHARGES.mobile.stepperPlus,
      })
    ).toBeInTheDocument()
  })
})

describe("vue mobile — Taxes", () => {
  test("une carte par taxe : nom, description sur une ligne et taux", async () => {
    renderPage("?view=taxes")
    const cards = await taxCards()
    const sales = within(cards).getByText("Taxe de vente").closest("li")!
    expect(within(sales).getByText("Sur chaque vente")).toBeInTheDocument()
    expect(within(sales).getByText("7 %")).toBeInTheDocument()
    expect(screen.getByText("2 taxes")).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  test("une taxe fixe affiche son montant en dollars, pas un pourcentage", async () => {
    fetchTaxes.mockResolvedValue(
      page([
        tax({
          id: "t3",
          name: "Frais de dossier",
          type: "fixed",
          value: 500,
        }),
      ])
    )
    renderPage("?view=taxes")
    // Le nom est aussi dans le simulateur : on prend celui de la carte (un `li`).
    const card = (await screen.findAllByText("Frais de dossier"))
      .map((element) => element.closest("li"))
      .find(Boolean)!
    expect(within(card).getByText("500 $")).toBeInTheDocument()
    expect(within(card).queryByText("500 %")).not.toBeInTheDocument()
  })

  test("une taxe sans description affiche un tiret", async () => {
    fetchTaxes.mockResolvedValue(page([tax({ description: null })]))
    renderPage("?view=taxes")
    const cards = await taxCards()
    expect(within(cards).getByText(TAX.noValue)).toBeInTheDocument()
  })

  test("le filtre « Type » est à côté de la recherche et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage("?view=taxes")
    await taxCards()
    press(screen.getByRole("combobox", { name: TAX.filter.type.label }))
    press(screen.getByRole("option", { name: TAX.type.percent }))
    await waitFor(() => expect(lastUrl()).toBe("?view=taxes&type=percent"))
    await waitFor(() =>
      expect(fetchTaxes).toHaveBeenCalledWith(
        expect.objectContaining({ pageSize: 15, type: "percent" }),
        expect.anything()
      )
    )
  })

  test("il n'y a pas de filtre « Sens », et le bouton flottant dit « Ajouter une taxe »", async () => {
    renderPage("?view=taxes")
    await taxCards()
    expect(
      screen.queryByRole("combobox", { name: MARGIN.filter.operator.label })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: TAX.button.create })
    ).toBeInTheDocument()
  })

  test("les onglets passent au-dessus de la recherche et gardent leur nombre", async () => {
    renderPage("?view=taxes")
    await taxCards()
    const tabs = screen.getByRole("tablist", { name: CHARGES.tabs.label })
    await waitFor(() => expect(tabs).toHaveTextContent("2"))
  })
})
