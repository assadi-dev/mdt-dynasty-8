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
import { Forbidden } from "@/core/http/http-errors"
import type { TransactionType } from "@/features/transaction-types/dto/schema"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"
import type { Tax } from "@/features/taxes/dto/schema"

import { ChargesPageClient } from "../components/charges-page-client"
import {
  fetchMarginCollectionApi,
  setMarginsZoneApi,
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
  setMarginsZoneApi: vi.fn(),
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
// Les marges et les taxes ; l'onglet « Secteurs » a son propre fichier (`zones-section.test.tsx`).
const ALL: ChargesAbilities = {
  margin: ALL_RIGHTS,
  tax: ALL_RIGHTS,
  zone: NO_RIGHTS,
}

const fetchMargins = vi.mocked(fetchMarginCollectionApi)
const setMarginsZone = vi.mocked(setMarginsZoneApi)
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
  margin({
    id: "m2",
    name: "Ventes LS",
    value: 10,
    operator: "increase",
    commercialMode: "sale",
  }),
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
        {/* Comme `Providers` : les fenêtres de la page s'ouvrent par le ModalProvider. */}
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
  // La liste et le nombre des onglets passent par la même route : le nombre est une page d'une ligne.
  fetchMargins.mockImplementation(async (query) =>
    page(query?.pageSize === 1 ? MARGINS.slice(0, 1) : MARGINS, MARGINS.length)
  )
  fetchTaxes.mockImplementation(async (query) =>
    page(query?.pageSize === 1 ? TAXES.slice(0, 1) : TAXES, TAXES.length)
  )
  // Le panneau « Filtres » et le formulaire d'une marge lisent les secteurs.
  fetchZones.mockImplementation(async () => page(ZONES))
})

afterEach(cleanup)

const marginsTable = () =>
  screen.findByRole("table", { name: MARGIN.table.label })

describe("onglets", () => {
  test("les marges s'affichent par défaut, avec leur nombre et celui des taxes", async () => {
    renderPage()
    const table = await marginsTable()
    await within(table).findByText("Location Blaine County")
    expect(within(table).getByText("Ventes LS")).toBeInTheDocument()

    const tabs = screen.getByRole("tablist", { name: CHARGES.tabs.label })
    const marginsTab = within(tabs).getByRole("tab", {
      name: new RegExp(CHARGES.tabs.margins),
    })
    expect(marginsTab).toHaveAttribute("aria-selected", "true")
    await waitFor(() => expect(marginsTab).toHaveTextContent("2"))
    expect(
      within(tabs).getByRole("tab", { name: new RegExp(CHARGES.tabs.taxes) })
    ).toHaveTextContent("2")
    // La liste demande la première page, les plus récentes d'abord.
    expect(fetchMargins).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 15,
        search: "",
        orderBy: "createdAt",
        orderDirection: "desc",
      },
      expect.anything()
    )
  })

  test("« Taxes » écrit l'onglet dans l'URL et charge les taxes", async () => {
    const { lastUrl } = renderPage()
    await marginsTable()
    fireEvent.click(
      screen.getByRole("tab", { name: new RegExp(CHARGES.tabs.taxes) })
    )

    const table = await screen.findByRole("table", { name: TAX.table.label })
    await within(table).findByText("Taxe de vente")
    expect(lastUrl()).toBe("?view=taxes")
    // La description se lit sous le nom.
    expect(within(table).getByText("Sur chaque vente")).toBeInTheDocument()
  })

  test("changer d'onglet efface la recherche, le tri et la page de l'onglet quitté", async () => {
    const { lastUrl } = renderPage(
      "?search=ls&orderBy=value&page=2&operator=increase"
    )
    await marginsTable()
    fireEvent.click(
      screen.getByRole("tab", { name: new RegExp(CHARGES.tabs.taxes) })
    )
    await waitFor(() => expect(lastUrl()).toBe("?view=taxes"))
  })

  test("un lien ?view=taxes rouvre l'onglet des taxes", async () => {
    renderPage("?view=taxes")
    expect(
      await screen.findByRole("table", { name: TAX.table.label })
    ).toBeInTheDocument()
    expect(fetchTaxes).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, pageSize: 15 }),
      expect.anything()
    )
  })

  test("sans le droit de lire les marges, seul l'onglet des taxes est proposé", async () => {
    renderPage("", { margin: NO_RIGHTS, tax: ALL_RIGHTS, zone: NO_RIGHTS })
    expect(
      await screen.findByRole("table", { name: TAX.table.label })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("tab", { name: new RegExp(CHARGES.tabs.margins) })
    ).not.toBeInTheDocument()
    // Aucune requête sur les marges : l'utilisateur n'y a pas droit.
    expect(fetchMargins).not.toHaveBeenCalled()
  })

  test("un lien vers un onglet interdit retombe sur celui qui est permis", async () => {
    renderPage("?view=taxes", {
      margin: ALL_RIGHTS,
      tax: NO_RIGHTS,
      zone: NO_RIGHTS,
    })
    expect(await marginsTable()).toBeInTheDocument()
    expect(fetchTaxes).not.toHaveBeenCalled()
  })

  test("sans aucun droit de lecture : la page l'explique, sans requête", () => {
    renderPage("", { margin: NO_RIGHTS, tax: NO_RIGHTS, zone: NO_RIGHTS })
    expect(screen.getByText(CHARGES.noAccess.title)).toBeInTheDocument()
    expect(screen.getByText(CHARGES.noAccess.description)).toBeInTheDocument()
    expect(fetchMargins).not.toHaveBeenCalled()
    expect(fetchTaxes).not.toHaveBeenCalled()
  })
})

describe("onglet Marges", () => {
  test("chaque ligne dit son sens par le mot et le signe, sans la couleur seule", async () => {
    renderPage()
    const table = await marginsTable()
    const reduction = (
      await within(table).findByText("Location Blaine County")
    ).closest("tr")!
    expect(
      within(reduction).getByText(MARGIN.operator.decrease, {
        selector: "span.inline-flex",
      })
    ).toBeInTheDocument()
    expect(within(reduction).getByText("− 20 %")).toBeInTheDocument()

    const increase = within(table).getByText("Ventes LS").closest("tr")!
    expect(
      within(increase).getByText(MARGIN.operator.increase, {
        selector: "span.inline-flex",
      })
    ).toBeInTheDocument()
    expect(within(increase).getByText("+ 10 %")).toBeInTheDocument()
  })

  test("chaque ligne dit si la marge s'applique à une location ou à une vente", async () => {
    renderPage()
    const table = await marginsTable()
    const rental = (
      await within(table).findByText("Location Blaine County")
    ).closest("tr")!
    expect(
      within(rental).getByText(MARGIN.commercialMode.rental)
    ).toBeInTheDocument()
    const sale = within(table).getByText("Ventes LS").closest("tr")!
    expect(
      within(sale).getByText(MARGIN.commercialMode.sale)
    ).toBeInTheDocument()
  })

  test("le formulaire d'ajout demande location ou vente, sans choix coché d'avance", async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole("button", { name: MARGIN.button.create })
    )
    const dialog = await screen.findByRole("dialog")
    for (const mode of ["rental", "sale"] as const) {
      expect(
        within(dialog).getByRole("radio", {
          name: new RegExp(MARGIN.commercialMode[mode]),
        })
      ).not.toBeChecked()
    }
  })

  test("le tableau n'a plus de colonne d'exemple : le prix de base se simule à droite", async () => {
    renderPage()
    const table = await marginsTable()
    expect(
      within(table).queryByRole("columnheader", { name: /Exemple/ })
    ).not.toBeInTheDocument()
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent)
    ).toEqual(
      expect.arrayContaining([
        MARGIN.column.name,
        MARGIN.column.operator,
        MARGIN.column.value,
      ])
    )
  })

  test("le simulateur suit la première ligne, puis la ligne cliquée", async () => {
    renderPage()
    const table = await marginsTable()
    const simulator = await screen.findByRole("complementary", {
      name: CHARGES.simulator.title,
    })
    // Première ligne : 400 − 20 % = 320.
    await within(simulator).findByText("Location Blaine County")
    expect(
      within(simulator).getByText("400 − (400 × 20) ÷ 100 = 320")
    ).toBeInTheDocument()

    fireEvent.click(within(table).getByText("Ventes LS"))
    await waitFor(() =>
      expect(
        within(simulator).getByText("400 + (400 × 10) ÷ 100 = 440")
      ).toBeInTheDocument()
    )
    expect(within(simulator).getByText("+ 10 %")).toBeInTheDocument()
  })

  // Les marges sont lues deux fois : la liste, et le nombre de l'onglet (une requête d'une ligne, `pageSize=1`).
  const lastMarginListQuery = () =>
    fetchMargins.mock.calls
      .map(([query]) => query)
      .findLast((query) => query?.pageSize !== 1)
  const openFilters = () =>
    fireEvent.click(
      screen.getByRole("button", {
        name: new RegExp(`^${MARGIN.filter.button}`),
      })
    )
  const zoneGroup = () =>
    screen.findByRole("group", { name: MARGIN.filter.zone.label })

  test("le panneau « Filtres » réunit le secteur (choix multiple) et le sens : « Appliquer » envoie les deux, ramène en page 1 et les écrit dans l'URL", async () => {
    const { lastUrl } = renderPage("?page=2")
    await marginsTable()
    // Plus de menu séparé dans la barre d'outils : tout passe par le panneau.
    expect(
      screen.queryByRole("combobox", { name: MARGIN.filter.operator.label })
    ).not.toBeInTheDocument()

    openFilters()
    const zones = within(await zoneGroup())
    await zones.findByRole("checkbox", { name: "Nord" })
    // « Sans secteur » en premier, puis chaque secteur ; rien n'est coché au départ (= tous les secteurs).
    expect(
      zones
        .getAllByRole("checkbox")
        .map((box) => box.getAttribute("aria-label"))
    ).toEqual([MARGIN.filter.zone.none, "Nord", "Sud"])
    for (const box of zones.getAllByRole("checkbox")) {
      expect(box).not.toBeChecked()
    }

    // Plusieurs secteurs, et le sens.
    fireEvent.click(zones.getByRole("checkbox", { name: "Nord" }))
    fireEvent.click(zones.getByRole("checkbox", { name: "Sud" }))
    press(screen.getByRole("combobox", { name: MARGIN.filter.operator.label }))
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      MARGIN.filter.operator.all,
      MARGIN.filter.operator.increase,
      MARGIN.filter.operator.decrease,
    ])
    press(screen.getByRole("option", { name: MARGIN.filter.operator.decrease }))
    // Tant qu'on n'a pas appliqué, rien ne part.
    expect(lastMarginListQuery()).not.toHaveProperty("zoneIds")

    fireEvent.click(screen.getByRole("button", { name: MARGIN.filter.apply }))
    await waitFor(() => {
      const params = new URLSearchParams(lastUrl())
      expect(params.get("operator")).toBe("decrease")
      expect(params.get("zoneIds")).toBe("zone-nord,zone-sud")
      expect(params.has("page")).toBe(false)
    })
    await waitFor(() =>
      expect(lastMarginListQuery()).toMatchObject({
        page: 1,
        operator: "decrease",
        zoneIds: ["zone-nord", "zone-sud"],
      })
    )
    // Le panneau se ferme à « Appliquer ».
    await waitFor(() =>
      expect(
        screen.queryByRole("group", { name: MARGIN.filter.zone.label })
      ).not.toBeInTheDocument()
    )
  })

  test("« Sans secteur » se combine aux secteurs cochés (l'un ou l'autre)", async () => {
    const { lastUrl } = renderPage()
    await marginsTable()
    openFilters()
    const zones = within(await zoneGroup())
    fireEvent.click(await zones.findByRole("checkbox", { name: "Sud" }))
    fireEvent.click(
      zones.getByRole("checkbox", { name: MARGIN.filter.zone.none })
    )
    fireEvent.click(screen.getByRole("button", { name: MARGIN.filter.apply }))
    await waitFor(() =>
      expect(new URLSearchParams(lastUrl()).get("zoneIds")).toBe(
        "zone-sud,none"
      )
    )
    await waitFor(() =>
      expect(lastMarginListQuery()).toMatchObject({
        zoneIds: ["zone-sud", "none"],
      })
    )
  })

  test("les filtres de l'URL pré-cochent le panneau, la pastille compte les listes actives, « Réinitialiser » vide le brouillon sans l'envoyer", async () => {
    renderPage("?zoneIds=zone-sud,none&operator=increase")
    await marginsTable()
    // Deux listes actives (le secteur et le sens), même avec deux secteurs cochés.
    const trigger = screen.getByRole("button", {
      name: new RegExp(`^${MARGIN.filter.button}`),
    })
    expect(trigger).toHaveAccessibleName(
      `${MARGIN.filter.button}${MARGIN.filter.active(2)}`
    )

    fireEvent.click(trigger)
    const zones = within(await zoneGroup())
    await waitFor(() =>
      expect(zones.getByRole("checkbox", { name: "Sud" })).toBeChecked()
    )
    expect(
      zones.getByRole("checkbox", { name: MARGIN.filter.zone.none })
    ).toBeChecked()
    expect(zones.getByRole("checkbox", { name: "Nord" })).not.toBeChecked()

    fireEvent.click(screen.getByRole("button", { name: MARGIN.filter.clear }))
    expect(zones.getByRole("checkbox", { name: "Sud" })).not.toBeChecked()
    // Réinitialiser ne fait que vider le brouillon : la liste reste filtrée jusqu'à « Appliquer ».
    expect(lastMarginListQuery()).toMatchObject({
      zoneIds: ["zone-sud", "none"],
      operator: "increase",
    })
    fireEvent.click(screen.getByRole("button", { name: MARGIN.filter.apply }))
    await waitFor(() => {
      expect(lastMarginListQuery()).not.toHaveProperty("zoneIds")
      expect(lastMarginListQuery()).not.toHaveProperty("operator")
    })
  })

  test("sans le droit de lire les secteurs : le panneau n'a que le sens", async () => {
    fetchZones.mockRejectedValue(new Forbidden("Interdit."))
    renderPage()
    await marginsTable()
    openFilters()
    expect(
      await screen.findByRole("combobox", {
        name: MARGIN.filter.operator.label,
      })
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.queryByRole("group", { name: MARGIN.filter.zone.label })
      ).not.toBeInTheDocument()
    )
  })

  test("une colonne « Secteur » montre celui de chaque marge, « — » sans secteur", async () => {
    fetchMargins.mockResolvedValue(
      page([
        margin({ zone: { id: "zone-nord", name: "Nord" } }),
        margin({ id: "m2", name: "Ventes LS", zone: null }),
      ])
    )
    renderPage()
    const table = await marginsTable()
    expect(
      within(table).getByRole("columnheader", {
        name: new RegExp(MARGIN.column.zone),
      })
    ).toBeInTheDocument()
    const withZone = (
      await within(table).findByText("Location Blaine County")
    ).closest("tr")!
    expect(within(withZone).getByText("Nord")).toBeInTheDocument()
    const without = within(table).getByText("Ventes LS").closest("tr")!
    expect(within(without).getByText(MARGIN.noZone)).toBeInTheDocument()
  })

  test("« Ajouter une marge » n'existe qu'avec le droit de création", async () => {
    renderPage()
    expect(
      await screen.findByRole("button", { name: MARGIN.button.create })
    ).toBeInTheDocument()
    cleanup()

    renderPage("", {
      margin: { ...ALL_RIGHTS, canCreate: false },
      tax: ALL_RIGHTS,
      zone: NO_RIGHTS,
    })
    await marginsTable()
    expect(
      screen.queryByRole("button", { name: MARGIN.button.create })
    ).not.toBeInTheDocument()
  })

  test("sans le droit de suppression : ni cases, ni menu d'actions de suppression", async () => {
    renderPage("", {
      margin: {
        ...ALL_RIGHTS,
        canDelete: false,
        canUpdate: false,
        canAssignZone: false,
      },
      tax: ALL_RIGHTS,
      zone: NO_RIGHTS,
    })
    const table = await marginsTable()
    await within(table).findByText("Location Blaine County")
    expect(within(table).queryAllByRole("checkbox")).toHaveLength(0)
    expect(
      within(table).queryByRole("button", {
        name: new RegExp(LIST.table.actions),
      })
    ).not.toBeInTheDocument()
  })

  test("cocher une ligne ouvre la barre d'actions groupées avec « Supprimer »", async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Ventes LS`,
      })
    )
    expect(await screen.findByText(/1\s+sélectionné$/)).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: MARGIN.button.deleteMany })
    ).toBeInTheDocument()
  })

  test("la barre d'actions groupées : « Affecter à un secteur », puis « Supprimer » en dernier", async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Ventes LS`,
      })
    )
    await screen.findByText(/1\s+sélectionné$/)
    const bar = screen.getByRole("toolbar")
    const actions: string[] = [
      MARGIN.button.assignZone,
      MARGIN.button.deleteMany,
    ]
    expect(
      within(bar)
        .getAllByRole("button")
        .map((button) => button.textContent ?? "")
        .filter((text) => actions.includes(text))
    ).toEqual(actions)
  })

  test("« Affecter à un secteur » ouvre la fenêtre de choix avec les marges cochées, sans rien envoyer", async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Ventes LS`,
      })
    )
    fireEvent.click(
      await screen.findByRole("button", { name: MARGIN.button.assignZone })
    )
    const modal = await screen.findByRole("dialog")
    expect(modal).toHaveTextContent(MARGIN.assignZone.title)
    expect(within(modal).getByText("Ventes LS")).toBeInTheDocument()
    // Un menu des secteurs, vide tant que rien n'est choisi.
    expect(
      await within(modal).findByRole("combobox", {
        name: new RegExp(`^${MARGIN.assignZone.label}`),
      })
    ).toHaveTextContent(MARGIN.assignZone.placeholder)
    expect(setMarginsZone).not.toHaveBeenCalled()
  })

  test("sans le droit de supprimer mais avec l'affectation : les cases et la barre restent, sans « Supprimer »", async () => {
    renderPage("", {
      margin: { ...ALL_RIGHTS, canDelete: false },
      tax: ALL_RIGHTS,
      zone: ALL_RIGHTS,
    })
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Ventes LS`,
      })
    )
    expect(
      await screen.findByRole("button", { name: MARGIN.button.assignZone })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: MARGIN.button.deleteMany })
    ).not.toBeInTheDocument()
  })

  test("sans le droit d'affecter (secteurs illisibles) : ni action de barre, ni action de ligne", async () => {
    renderPage("", {
      margin: { ...ALL_RIGHTS, canAssignZone: false },
      tax: ALL_RIGHTS,
      zone: NO_RIGHTS,
    })
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Ventes LS`,
      })
    )
    await screen.findByRole("button", { name: MARGIN.button.deleteMany })
    expect(
      screen.queryByRole("button", { name: MARGIN.button.assignZone })
    ).not.toBeInTheDocument()

    cleanup()
    renderPage("", {
      margin: { ...ALL_RIGHTS, canAssignZone: false },
      tax: ALL_RIGHTS,
      zone: NO_RIGHTS,
    })
    fireEvent.click(
      await screen.findByRole("button", {
        name: `${LIST.table.actionsFor} Ventes LS`,
      })
    )
    expect(
      (await screen.findAllByRole("menuitem")).map((item) => item.textContent)
    ).toEqual([MARGIN.rowAction.edit, MARGIN.rowAction.delete])
  })

  test("le menu « ⋮ » d'une ligne : « Affecter à un secteur », « Modifier », puis « Supprimer » en dernier", async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole("button", {
        name: `${LIST.table.actionsFor} Ventes LS`,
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

  test("aucune marge : l'état vide invite à en ajouter", async () => {
    fetchMargins.mockResolvedValue(page([]))
    renderPage()
    expect(await screen.findByText(MARGIN.empty.title)).toBeInTheDocument()
    // Le simulateur n'a rien à simuler.
    expect(screen.getByText(CHARGES.simulator.empty)).toBeInTheDocument()
  })

  test("une recherche sans résultat : « Effacer les filtres » vide l'URL", async () => {
    fetchMargins.mockResolvedValue(page([]))
    const { lastUrl } = renderPage("?search=zzz&operator=increase")
    fireEvent.click(
      await screen.findByRole("button", { name: MARGIN.filter.reset })
    )
    await waitFor(() => expect(lastUrl()).toBe(""))
  })

  test("un chargement en échec propose de réessayer", async () => {
    fetchMargins.mockRejectedValue(new Error("boom"))
    renderPage()
    expect(await screen.findByRole("alert")).toHaveTextContent(LIST.error.title)
    expect(
      screen.getByRole("button", { name: LIST.error.retry })
    ).toBeInTheDocument()
  })
})

// Les taxes sont lues deux fois : la liste, et le nombre de l'onglet (une requête d'une ligne, `pageSize=1`).
const lastTaxListQuery = () =>
  fetchTaxes.mock.calls
    .map(([query]) => query)
    .findLast((query) => query?.pageSize !== 1)

describe("onglet Taxes", () => {
  test("chaque ligne dit son taux, sans colonne de montant ; le simulateur calcule la taxe choisie", async () => {
    renderPage("?view=taxes")
    const table = await screen.findByRole("table", { name: TAX.table.label })
    const row = (await within(table).findByText("Taxe de vente")).closest("tr")!
    expect(within(row).getByText("7 %")).toBeInTheDocument()
    expect(
      within(table).queryByRole("columnheader", { name: /Montant/ })
    ).not.toBeInTheDocument()

    const simulator = screen.getByRole("complementary", {
      name: CHARGES.simulator.title,
    })
    expect(
      await within(simulator).findByText("400 + (400 × 7) ÷ 100 = 428")
    ).toBeInTheDocument()
    // Le total s'écrit en grand, et la barre de comparaison le répète.
    expect(within(simulator).getAllByText("428 $")).toHaveLength(2)

    fireEvent.click(within(table).getByText("Taxe de luxe"))
    await waitFor(() =>
      expect(
        within(simulator).getByText("400 + (400 × 10) ÷ 100 = 440")
      ).toBeInTheDocument()
    )
  })

  const FIXED_TAX = tax({
    id: "t3",
    name: "Frais de dossier",
    type: "fixed",
    value: 500,
    description: null,
  })

  test("une colonne « Type » dit si la taxe est en pourcentage ou fixe, et la valeur s'écrit en % ou en $", async () => {
    fetchTaxes.mockResolvedValue(page([tax({}), FIXED_TAX]))
    renderPage("?view=taxes")
    const table = await screen.findByRole("table", { name: TAX.table.label })
    expect(
      within(table).getByRole("columnheader", {
        name: new RegExp(TAX.column.type),
      })
    ).toBeInTheDocument()

    const percentRow = (
      await within(table).findByText("Taxe de vente")
    ).closest("tr")!
    expect(within(percentRow).getByText(TAX.type.percent)).toBeInTheDocument()
    expect(within(percentRow).getByText("7 %")).toBeInTheDocument()

    const fixedRow = within(table).getByText("Frais de dossier").closest("tr")!
    expect(within(fixedRow).getByText(TAX.type.fixed)).toBeInTheDocument()
    expect(within(fixedRow).getByText("500 $")).toBeInTheDocument()
  })

  test("le simulateur ajoute le montant d'une taxe fixe tel quel au prix", async () => {
    fetchTaxes.mockResolvedValue(page([FIXED_TAX, tax({})]))
    renderPage("?view=taxes")
    await screen.findByRole("table", { name: TAX.table.label })

    const simulator = screen.getByRole("complementary", {
      name: CHARGES.simulator.title,
    })
    expect(
      await within(simulator).findByText("400 + 500 = 900")
    ).toBeInTheDocument()
    expect(within(simulator).getAllByText("900 $")).toHaveLength(2)
    expect(within(simulator).getByText("+ 500 $")).toBeInTheDocument()
    expect(
      within(simulator).getByText("Frais de dossier · 500 $")
    ).toBeInTheDocument()
  })

  test("une taxe sans description affiche un tiret", async () => {
    fetchTaxes.mockResolvedValue(page([tax({ description: null })]))
    renderPage("?view=taxes")
    const table = await screen.findByRole("table", { name: TAX.table.label })
    const row = (await within(table).findByText("Taxe de vente")).closest("tr")!
    expect(within(row).getByText(TAX.noValue)).toBeInTheDocument()
  })

  test("le filtre « Type » propose Tous les types, Fixe, Pourcentage ; il part en `type`, ramène en page 1 et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage("?view=taxes&page=2")
    await screen.findByRole("table", { name: TAX.table.label })
    const filter = screen.getByRole("combobox", {
      name: TAX.filter.type.label,
    })
    expect(filter).toHaveTextContent(TAX.filter.type.all)

    press(filter)
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      TAX.filter.type.all,
      TAX.type.fixed,
      TAX.type.percent,
    ])
    press(screen.getByRole("option", { name: TAX.type.fixed }))

    await waitFor(() => expect(lastUrl()).toBe("?view=taxes&type=fixed"))
    await waitFor(() =>
      expect(lastTaxListQuery()).toMatchObject({ page: 1, type: "fixed" })
    )
  })

  test("« Tous les types » retire le filtre de l'URL et de la requête", async () => {
    const { lastUrl } = renderPage("?view=taxes&type=percent")
    await screen.findByRole("table", { name: TAX.table.label })
    const filter = screen.getByRole("combobox", {
      name: TAX.filter.type.label,
    })
    expect(filter).toHaveTextContent(TAX.type.percent)
    await waitFor(() =>
      expect(lastTaxListQuery()).toMatchObject({ type: "percent" })
    )

    press(filter)
    press(screen.getByRole("option", { name: TAX.filter.type.all }))
    await waitFor(() => expect(lastUrl()).toBe("?view=taxes"))
    await waitFor(() => expect(lastTaxListQuery()).not.toHaveProperty("type"))
  })

  test("un filtre sans résultat : « Effacer les filtres » remet toutes les taxes", async () => {
    fetchTaxes.mockResolvedValue(page([]))
    const { lastUrl } = renderPage("?view=taxes&type=fixed")
    fireEvent.click(
      await screen.findByRole("button", { name: TAX.filter.reset })
    )
    await waitFor(() => expect(lastUrl()).toBe("?view=taxes"))
  })

  test("changer d'onglet efface aussi le filtre « Type »", async () => {
    const { lastUrl } = renderPage("?view=taxes&type=fixed&page=2")
    await screen.findByRole("table", { name: TAX.table.label })
    fireEvent.click(
      screen.getByRole("tab", { name: new RegExp(CHARGES.tabs.margins) })
    )
    await waitFor(() => expect(lastUrl()).toBe(""))
  })

  test("il n'y a pas de filtre « Sens » : une taxe s'ajoute toujours", async () => {
    renderPage("?view=taxes")
    await screen.findByRole("table", { name: TAX.table.label })
    expect(
      screen.queryByRole("combobox", { name: MARGIN.filter.operator.label })
    ).not.toBeInTheDocument()
  })

  test("« Ajouter une taxe » ouvre le formulaire dans la fenêtre unique", async () => {
    renderPage("?view=taxes")
    fireEvent.click(
      await screen.findByRole("button", { name: TAX.button.create })
    )
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByText(TAX.form.createTitle)).toBeInTheDocument()
    expect(
      within(dialog).getByRole("button", { name: TAX.button.submitCreate })
    ).toBeInTheDocument()
  })
})
