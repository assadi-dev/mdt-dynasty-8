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
import { ZONE } from "@/constants/zone"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"

import { ChargesPageClient } from "../components/charges-page-client"
import { fetchMarginCollectionApi } from "../services/margins.api"
import { fetchTaxCollectionApi } from "../services/taxes.api"
import { fetchZoneCollectionApi } from "../services/zones.api"
import type {
  ChargesAbilities,
  MarginAbilities,
  ResourceAbilities,
} from "../types/charges"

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
const READ_ONLY: ResourceAbilities = { ...NO_RIGHTS, canRead: true }
const ALL: ChargesAbilities = {
  margin: ALL_RIGHTS,
  tax: ALL_RIGHTS,
  zone: ALL_RIGHTS,
}
// Seuls les secteurs se lisent : l'onglet s'ouvre sans paramètre d'URL.
const ZONES_ONLY: ChargesAbilities = {
  margin: NO_RIGHTS,
  tax: NO_RIGHTS,
  zone: ALL_RIGHTS,
}

const fetchMargins = vi.mocked(fetchMarginCollectionApi)
const fetchTaxes = vi.mocked(fetchTaxCollectionApi)
const fetchZones = vi.mocked(fetchZoneCollectionApi)

const zone = (overrides: Partial<ZoneWithUsage>): ZoneWithUsage => ({
  id: "z1",
  name: "Nord",
  description: "Blaine County",
  transactionTypeCount: 0,
  createdAt: new Date("2026-11-01T10:00:00Z"),
  updatedAt: new Date("2026-11-02T10:00:00Z"),
  ...overrides,
})

const ZONES = [
  zone({}),
  zone({ id: "z2", name: "Sud", description: null }),
  zone({ id: "z3", name: "Port", description: "Docks de Los Santos" }),
]

const page = <T,>(items: T[], total = items.length) => ({
  items,
  total,
  page: 1,
  pageSize: 15,
  pageCount: 1,
})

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
  // La liste et le nombre de l'onglet passent par la même route : le nombre est une page d'une ligne.
  fetchZones.mockImplementation(async (query) =>
    page(query?.pageSize === 1 ? ZONES.slice(0, 1) : ZONES, ZONES.length)
  )
  fetchMargins.mockResolvedValue(page([]))
  fetchTaxes.mockResolvedValue(page([]))
})

afterEach(cleanup)

const zonesTable = () => screen.findByRole("table", { name: ZONE.table.label })
const zonesTab = () =>
  screen.getByRole("tab", { name: new RegExp(CHARGES.tabs.zones) })

// La dernière requête de la liste (la requête du nombre de l'onglet est une page d'une ligne).
const lastListQuery = () =>
  fetchZones.mock.calls
    .map(([query]) => query)
    .findLast((query) => query?.pageSize !== 1)

describe("onglet Secteurs", () => {
  test("« Secteurs » est le troisième onglet, avec son nombre ; l'ouvrir écrit ?view=zones et charge les zones", async () => {
    const { lastUrl } = renderPage()
    await screen.findByRole("table", { name: /marges/i })

    const tabs = screen.getByRole("tablist", { name: CHARGES.tabs.label })
    expect(
      within(tabs)
        .getAllByRole("tab")
        .map((tab) => tab.textContent?.replace(/\d+$/, ""))
    ).toEqual([CHARGES.tabs.margins, CHARGES.tabs.taxes, CHARGES.tabs.zones])
    await waitFor(() => expect(zonesTab()).toHaveTextContent("3"))

    fireEvent.click(zonesTab())
    const table = await zonesTable()
    expect(await within(table).findByText("Nord")).toBeInTheDocument()
    expect(within(table).getByText("Sud")).toBeInTheDocument()
    expect(lastUrl()).toBe("?view=zones")
  })

  test("un lien ?view=zones rouvre l'onglet ; la première page est demandée, les derniers ajoutés d'abord", async () => {
    renderPage("?view=zones")
    await zonesTable()
    expect(zonesTab()).toHaveAttribute("aria-selected", "true")
    expect(fetchZones).toHaveBeenCalledWith(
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

  test("chaque ligne montre le nom, la description (« — » sans description) et la date d'ajout, puis ses actions", async () => {
    renderPage("?view=zones")
    const table = await zonesTable()
    const nord = (await within(table).findByText("Nord")).closest("tr")!
    expect(within(nord).getByText("Blaine County")).toBeInTheDocument()
    expect(within(nord).getByText(/1 nov\.? 2026/)).toBeInTheDocument()
    const sud = within(table).getByText("Sud").closest("tr")!
    expect(within(sud).getByText(ZONE.noValue)).toBeInTheDocument()

    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent)
        .filter(Boolean)
    ).toEqual([
      ZONE.column.name,
      ZONE.column.margins,
      ZONE.column.createdAt,
      LIST.table.actions,
    ])
  })

  test("la colonne « Marges » donne le nombre de marges du secteur, en lien vers l'onglet Marges filtré sur lui", async () => {
    fetchZones.mockImplementation(async () =>
      page([
        zone({ id: "z1", name: "Nord", transactionTypeCount: 2 }),
        zone({ id: "z2", name: "Sud", transactionTypeCount: 1 }),
        zone({ id: "z3", name: "Port", transactionTypeCount: 0 }),
      ])
    )
    renderPage("?view=zones")
    const table = await zonesTable()

    const nord = (await within(table).findByText("Nord")).closest("tr")!
    const link = within(nord).getByRole("link", {
      name: `2 ${ZONE.margins.many}, ${ZONE.margins.open} Nord`,
    })
    expect(link).toHaveTextContent(`2 ${ZONE.margins.many}`)
    // Le lien rouvre la page sur l'onglet Marges (par défaut), filtré par ce secteur.
    expect(link).toHaveAttribute(
      "href",
      "/dashboard/margin-and-taxes?zoneIds=z1"
    )
    // Au singulier pour une marge.
    const sud = within(table).getByText("Sud").closest("tr")!
    expect(within(sud).getByRole("link")).toHaveTextContent(
      `1 ${ZONE.margins.one}`
    )
    // Sans marge : « Aucune », pas de lien.
    const port = within(table).getByText("Port").closest("tr")!
    expect(within(port).getByText(ZONE.margins.none)).toBeInTheDocument()
    expect(within(port).queryByRole("link")).not.toBeInTheDocument()
  })

  test("la colonne « Marges » ne se trie pas (l'API ne le sait pas)", async () => {
    renderPage("?view=zones")
    const table = await zonesTable()
    await within(table).findByText("Nord")
    const header = within(table).getByRole("columnheader", {
      name: new RegExp(ZONE.column.margins),
    })
    expect(within(header).queryByRole("button")).not.toBeInTheDocument()
  })

  test("sans le droit de lire les zones : pas d'onglet, aucune requête", async () => {
    renderPage("", { ...ALL, zone: NO_RIGHTS })
    await screen.findByRole("table", { name: /marges/i })
    expect(
      screen.queryByRole("tab", { name: new RegExp(CHARGES.tabs.zones) })
    ).not.toBeInTheDocument()
    expect(fetchZones).not.toHaveBeenCalled()
  })

  test("un lien ?view=zones sans le droit retombe sur le premier onglet permis", async () => {
    renderPage("?view=zones", { ...ALL, zone: NO_RIGHTS })
    expect(
      await screen.findByRole("table", { name: /marges/i })
    ).toBeInTheDocument()
    expect(fetchZones).not.toHaveBeenCalled()
  })

  test("avec les seuls secteurs en lecture, la page s'ouvre dessus", async () => {
    renderPage("", ZONES_ONLY)
    expect(await zonesTable()).toBeInTheDocument()
    expect(fetchMargins).not.toHaveBeenCalled()
    expect(fetchTaxes).not.toHaveBeenCalled()
  })

  test("sans aucun droit de lecture : la page l'explique, sans requête", () => {
    renderPage("", { margin: NO_RIGHTS, tax: NO_RIGHTS, zone: NO_RIGHTS })
    expect(screen.getByText(CHARGES.noAccess.title)).toBeInTheDocument()
    expect(fetchZones).not.toHaveBeenCalled()
  })

  test("changer d'onglet efface la recherche, le tri et la page de l'onglet quitté", async () => {
    const { lastUrl } = renderPage(
      "?view=zones&search=nord&orderBy=name&page=2"
    )
    await zonesTable()
    fireEvent.click(
      screen.getByRole("tab", { name: new RegExp(CHARGES.tabs.margins) })
    )
    await waitFor(() => expect(lastUrl()).toBe(""))
  })
})

describe("recherche", () => {
  test("la frappe part vers l'API après une pause, ramène en page 1 et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage("?view=zones&page=2")
    await zonesTable()

    fireEvent.change(
      screen.getByRole("searchbox", { name: ZONE.search.label }),
      { target: { value: "nord" } }
    )
    await waitFor(() => expect(lastUrl()).toContain("search=nord"))
    await waitFor(() =>
      expect(lastListQuery()).toMatchObject({ page: 1, search: "nord" })
    )
  })

  test("une recherche sans résultat : « Effacer la recherche » remet toutes les zones", async () => {
    fetchZones.mockResolvedValue(page([]))
    const { lastUrl } = renderPage("?view=zones&search=zzz")
    fireEvent.click(
      await screen.findByRole("button", { name: ZONE.filter.reset })
    )
    await waitFor(() => expect(lastUrl()).toBe("?view=zones"))
  })

  test("aucun secteur : l'état vide l'explique, sans proposer d'effacer", async () => {
    fetchZones.mockResolvedValue(page([]))
    renderPage("?view=zones")
    expect(await screen.findByText(ZONE.empty.title)).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: ZONE.filter.reset })
    ).not.toBeInTheDocument()
  })
})

describe("tri", () => {
  test("les deux colonnes, Secteur et Ajouté le, sont triables ; la date d'ajout décroissante est affichée au départ", async () => {
    renderPage("?view=zones")
    const table = await zonesTable()
    expect(
      within(table).getByRole("columnheader", {
        name: new RegExp(ZONE.column.createdAt),
      })
    ).toHaveAttribute("aria-sort", "descending")
    for (const label of [ZONE.column.name, ZONE.column.createdAt]) {
      expect(
        within(table).getByRole("button", {
          name: new RegExp(`${LIST.table.sortBy} ${label}`),
        })
      ).toBeInTheDocument()
    }
  })

  test("trier par nom : croissant, puis décroissant, vers l'API et dans l'URL", async () => {
    const { lastUrl } = renderPage("?view=zones&page=2")
    const table = await zonesTable()
    const header = () =>
      within(table).getByRole("columnheader", {
        name: new RegExp(ZONE.column.name),
      })

    fireEvent.click(within(header()).getByRole("button"))
    await waitFor(() =>
      expect(header()).toHaveAttribute("aria-sort", "ascending")
    )
    expect(lastListQuery()).toMatchObject({
      page: 1,
      orderBy: "name",
      orderDirection: "asc",
    })
    expect(lastUrl()).toContain("orderBy=name")

    fireEvent.click(within(header()).getByRole("button"))
    await waitFor(() =>
      expect(header()).toHaveAttribute("aria-sort", "descending")
    )
    expect(lastListQuery()).toMatchObject({
      orderBy: "name",
      orderDirection: "desc",
    })
  })

  test("trier par date d'ajout : un clic sur la colonne déjà décroissante la passe en croissant", async () => {
    renderPage("?view=zones")
    const table = await zonesTable()
    const header = () =>
      within(table).getByRole("columnheader", {
        name: new RegExp(ZONE.column.createdAt),
      })

    fireEvent.click(within(header()).getByRole("button"))
    await waitFor(() =>
      expect(header()).toHaveAttribute("aria-sort", "ascending")
    )
    expect(lastListQuery()).toMatchObject({
      orderBy: "createdAt",
      orderDirection: "asc",
    })
  })
})

describe("actions métier", () => {
  test("« Ajouter un secteur » ouvre le formulaire dans la fenêtre unique", async () => {
    renderPage("?view=zones")
    fireEvent.click(
      await screen.findByRole("button", { name: ZONE.button.create })
    )
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByText(ZONE.form.createTitle)).toBeInTheDocument()
    expect(
      within(dialog).getByRole("button", { name: ZONE.button.submitCreate })
    ).toBeInTheDocument()
  })

  test("« Ajouter un secteur » n'existe qu'avec le droit de création", async () => {
    renderPage("?view=zones", {
      ...ALL,
      zone: { ...ALL_RIGHTS, canCreate: false },
    })
    await zonesTable()
    expect(
      screen.queryByRole("button", { name: ZONE.button.create })
    ).not.toBeInTheDocument()
  })

  test("le menu « ⋮ » d'une ligne : Modifier, puis Supprimer tout en bas", async () => {
    renderPage("?view=zones")
    fireEvent.click(
      await screen.findByRole("button", {
        name: `${LIST.table.actionsFor} Nord`,
      })
    )
    await screen.findAllByRole("menuitem")
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent)
    ).toEqual([ZONE.rowAction.edit, ZONE.rowAction.delete])
  })

  test("« Modifier » ouvre le formulaire repris du secteur", async () => {
    renderPage("?view=zones")
    fireEvent.click(
      await screen.findByRole("button", {
        name: `${LIST.table.actionsFor} Nord`,
      })
    )
    fireEvent.click(
      await screen.findByRole("menuitem", { name: ZONE.rowAction.edit })
    )
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByText(ZONE.form.editTitle)).toBeInTheDocument()
    expect(
      within(dialog).getByRole("textbox", {
        name: new RegExp(`^${ZONE.form.name}`),
      })
    ).toHaveValue("Nord")
  })

  test("« Supprimer » d'une ligne ouvre la confirmation", async () => {
    renderPage("?view=zones")
    fireEvent.click(
      await screen.findByRole("button", {
        name: `${LIST.table.actionsFor} Nord`,
      })
    )
    fireEvent.click(
      await screen.findByRole("menuitem", { name: ZONE.rowAction.delete })
    )
    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      ZONE.dialog.deleteTitle
    )
  })

  test("cocher des lignes ouvre la barre d'actions groupées avec « Supprimer » ; elle ouvre la confirmation du nombre", async () => {
    renderPage("?view=zones")
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Nord`,
      })
    )
    fireEvent.click(
      screen.getByRole("checkbox", { name: `${LIST.table.selectRow} Sud` })
    )
    expect(await screen.findByText(/2\s+sélectionnés$/)).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole("button", { name: ZONE.button.deleteMany })
    )
    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      "Supprimer 2 secteurs ?"
    )
  })

  test("sans le droit de suppression : ni cases, ni « Supprimer » dans le menu", async () => {
    renderPage("?view=zones", {
      ...ALL,
      zone: { ...ALL_RIGHTS, canDelete: false },
    })
    const table = await zonesTable()
    await within(table).findByText("Nord")
    expect(within(table).queryAllByRole("checkbox")).toHaveLength(0)

    fireEvent.click(
      within(table).getByRole("button", {
        name: `${LIST.table.actionsFor} Nord`,
      })
    )
    await screen.findAllByRole("menuitem")
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent)
    ).toEqual([ZONE.rowAction.edit])
  })

  test("en lecture seule : ni colonne d'actions, ni cases, ni bouton d'ajout", async () => {
    renderPage("?view=zones", { ...ALL, zone: READ_ONLY })
    const table = await zonesTable()
    await within(table).findByText("Nord")
    expect(within(table).queryAllByRole("checkbox")).toHaveLength(0)
    expect(
      within(table).queryByRole("button", {
        name: new RegExp(LIST.table.actionsFor),
      })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: ZONE.button.create })
    ).not.toBeInTheDocument()
  })
})

describe("erreur", () => {
  test("un chargement en échec propose de réessayer", async () => {
    fetchZones.mockRejectedValue(new Error("boom"))
    renderPage("?view=zones")
    expect(await screen.findByRole("alert")).toHaveTextContent(LIST.error.title)
    expect(
      screen.getByRole("button", { name: LIST.error.retry })
    ).toBeInTheDocument()
  })
})
