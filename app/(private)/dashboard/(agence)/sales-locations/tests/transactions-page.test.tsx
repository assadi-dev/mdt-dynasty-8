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

import { fetchPropertyCategoryCollectionApi } from "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.api"
import { fetchMarginCollectionApi } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/margins.api"
import { fetchZoneCollectionApi } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/zones.api"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { LIST } from "@/constants/list"
import { TRANSACTION } from "@/constants/transaction"
import { Forbidden, NotFound } from "@/core/http/http-errors"
import {
  TRANSACTION_STATUSES,
  type Transaction,
} from "@/features/transactions/dto/schema"
import { toast } from "@/lib/toaster"

import { TransactionsPageClient } from "../components/transactions-page-client"
import {
  fetchTransactionCollectionApi,
  removeTransactionApi,
  removeTransactionsApi,
  setTransactionsStatusApi,
  updateTransactionApi,
} from "../services/transactions.api"
import { TRANSACTIONS } from "../services/transactions.queries"
import type { TransactionAbilities } from "../types/transaction"

vi.mock("../services/transactions.api", () => ({
  fetchTransactionCollectionApi: vi.fn(),
  removeTransactionApi: vi.fn(),
  removeTransactionsApi: vi.fn(),
  setTransactionsStatusApi: vi.fn(),
  updateTransactionApi: vi.fn(),
}))
// Les choix du panneau « Filtres » : les catégories de biens (page Biens) et les types de transaction (page
// Marges et taxes).
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.api",
  () => ({
    fetchPropertyTypeCollectionApi: vi.fn(),
    fetchPropertyCategoryCollectionApi: vi.fn(),
  })
)
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/margins.api",
  () => ({
    fetchMarginCollectionApi: vi.fn(),
  })
)
// Les secteurs du panneau « Filtres » (page Marges, taxes et secteurs).
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/zones.api",
  () => ({
    fetchZoneCollectionApi: vi.fn(),
  })
)
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const fetchTransactions = vi.mocked(fetchTransactionCollectionApi)
const removeOne = vi.mocked(removeTransactionApi)
const removeMany = vi.mocked(removeTransactionsApi)
const setStatusMany = vi.mocked(setTransactionsStatusApi)
const updateOne = vi.mocked(updateTransactionApi)
const fetchCategories = vi.mocked(fetchPropertyCategoryCollectionApi)
const fetchTypes = vi.mocked(fetchMarginCollectionApi)
const fetchZones = vi.mocked(fetchZoneCollectionApi)

const ALL: TransactionAbilities = {
  canRead: true,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
}

const transaction = (overrides: Partial<Transaction>): Transaction => ({
  id: "s1",
  client: {
    id: "c1",
    firstName: "Mitch",
    lastName: "Crown",
    phone: "555-5959",
  },
  property: {
    id: "p1",
    name: "Eli House",
    category: "Décorations Proposées",
    type: "Décorations Proposées",
  },
  seller: { id: "e1", firstName: "Leon", lastName: "Bad" },
  zone: null,
  transactionTypeId: "t1",
  commercialMode: "rental",
  status: "ongoing",
  keyCount: 2,
  keyNumber: "5049",
  invoiceNumber: null,
  basePrice: 60,
  margin: { name: "Location LS", value: 0, operator: "increase" },
  taxes: [],
  total: 60,
  createdAt: new Date("2026-10-06T10:48:00Z"),
  updatedAt: new Date("2026-10-06T10:48:00Z"),
  ...overrides,
})

const TRANSACTIONS_DATA = [
  transaction({ zone: { id: "zone-nord", name: "Nord" } }),
  transaction({
    id: "s2",
    property: {
      id: "p2",
      name: "Appart Lesters",
      category: "Appartement",
      type: "Appartement",
    },
    client: {
      id: "c2",
      firstName: "Clarck",
      lastName: "Allen",
      phone: null,
    },
    seller: { id: "e2", firstName: "Willy", lastName: "Callahan" },
    keyNumber: "5048",
    invoiceNumber: "F-2026-0142",
    margin: { name: "Location Blaine County", value: 20, operator: "decrease" },
    total: 36,
    status: "terminated",
    commercialMode: "sale",
  }),
]

const page = <T,>(items: T[], total = items.length) => ({
  items,
  total,
  page: 1,
  pageSize: 10,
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

function renderPage(searchParams = "", abilities = ALL) {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        {/* Comme `Providers` : les fenêtres de la page s'ouvrent par le ModalProvider. */}
        <ModalProvider>
          <TransactionsPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return {
    lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "",
    invalidate,
  }
}

const table = () =>
  screen.findByRole("table", { name: TRANSACTION.table.label })

beforeEach(() => {
  vi.resetAllMocks()
  fetchTransactions.mockResolvedValue(
    page(TRANSACTIONS_DATA) as Awaited<
      ReturnType<typeof fetchTransactionCollectionApi>
    >
  )
  fetchCategories.mockResolvedValue(
    page([
      { id: "cat-1", name: "Appartement" },
      { id: "cat-2", name: "Entrepôt" },
    ]) as never
  )
  fetchTypes.mockResolvedValue(
    page([
      { id: "t1", name: "Location LS" },
      { id: "t2", name: "Ventes LS" },
    ]) as never
  )
  fetchZones.mockResolvedValue(
    page([
      { id: "zone-nord", name: "Nord" },
      { id: "zone-sud", name: "Sud" },
    ]) as never
  )
})

afterEach(cleanup)

describe("tableau", () => {
  test("chaque ligne dit le bien et sa catégorie, le prix et le mode, le client et son téléphone", async () => {
    renderPage()
    const rows = await table()
    const first = (await within(rows).findByText("Eli House")).closest("tr")!
    expect(within(first).getByText("Décorations Proposées")).toBeInTheDocument()
    expect(within(first).getByText("$60")).toBeInTheDocument()
    // Le mode de commercialisation, dessous le prix ; ni le secteur ni le type (le nom de la marge) ne s'écrivent plus
    // dans le tableau.
    expect(
      within(first).getByText(TRANSACTION.form.commercialMode.rental)
    ).toBeInTheDocument()
    expect(within(first).queryByText("Nord")).not.toBeInTheDocument()
    expect(within(first).queryByText("Location LS")).not.toBeInTheDocument()
    // « Prénom Nom », jamais « Nom Prénom ».
    expect(within(first).getByText("Mitch Crown")).toBeInTheDocument()
    expect(within(first).getByText("555-5959")).toBeInTheDocument()

    const second = within(rows).getByText("Appart Lesters").closest("tr")!
    expect(within(second).getByText("$36")).toBeInTheDocument()
    // Une vente : « Vente ».
    expect(
      within(second).getByText(TRANSACTION.form.commercialMode.sale)
    ).toBeInTheDocument()
    expect(
      within(second).queryByText(TRANSACTION.filter.zone.none)
    ).not.toBeInTheDocument()
    expect(
      within(second).queryByText("Location Blaine County")
    ).not.toBeInTheDocument()
    expect(within(second).getByText("Clarck Allen")).toBeInTheDocument()
  })

  test("l'en-tête de la colonne du prix dit « Prix · Mode »", async () => {
    renderPage()
    const rows = await table()
    expect(
      within(rows).getByRole("columnheader", {
        name: new RegExp(TRANSACTION.column.price),
      })
    ).toBeInTheDocument()
    expect(TRANSACTION.column.price).toBe("Prix · Mode")
  })

  test("le vendeur : ses initiales et « Prénom Nom » ; la clé et la facture ; la date", async () => {
    renderPage()
    const rows = await table()
    const first = (await within(rows).findByText("Eli House")).closest("tr")!
    expect(within(first).getByText("LB")).toBeInTheDocument()
    expect(within(first).getByText("Leon Bad")).toBeInTheDocument()
    expect(within(first).getByText("5049")).toBeInTheDocument()
    // Pas de facture : un tiret.
    expect(within(first).getByText(TRANSACTION.noValue)).toBeInTheDocument()
    expect(within(first).getByText(/^\d{2}-\d{2}-2026$/)).toBeInTheDocument()

    const second = within(rows).getByText("Appart Lesters").closest("tr")!
    expect(within(second).getByText("F-2026-0142")).toBeInTheDocument()
  })

  test("le statut se lit par un mot, pour chacun des cinq", async () => {
    fetchTransactions.mockResolvedValue(
      page(
        TRANSACTION_STATUSES.map((status, index) =>
          transaction({
            id: `s-${status}`,
            status,
            keyNumber: `10${index}`,
          })
        )
      ) as never
    )
    renderPage()
    const rows = await table()
    await within(rows).findAllByText("Eli House")
    for (const status of TRANSACTION_STATUSES) {
      expect(
        within(rows).getByText(TRANSACTION.status[status])
      ).toBeInTheDocument()
    }
  })

  test("la première page, les plus récentes d'abord, 10 par page", async () => {
    renderPage()
    await table()
    expect(fetchTransactions).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 10,
        search: "",
        orderBy: "createdAt",
        orderDirection: "desc",
      },
      expect.anything()
    )
  })

  test("par défaut, tri par date de création décroissante, annoncé sur la colonne « Date »", async () => {
    renderPage()
    const rows = await table()
    await within(rows).findByText("Eli House")
    expect(
      within(rows).getByRole("columnheader", {
        name: new RegExp(TRANSACTION.column.date),
      })
    ).toHaveAttribute("aria-sort", "descending")
    // Aucune autre colonne n'est triée.
    expect(
      within(rows)
        .getAllByRole("columnheader")
        .filter((header) => header.hasAttribute("aria-sort"))
    ).toHaveLength(1)
  })

  test("« Bien » est verrouillée dans « Colonnes » ; la facture n'a pas de tri", async () => {
    renderPage()
    const rows = await table()
    await within(rows).findByText("Eli House")
    expect(
      within(rows).getByRole("columnheader", {
        name: new RegExp(TRANSACTION.column.invoiceNumber),
      })
    ).not.toHaveAttribute("aria-sort")
  })

  test("trier « Client » envoie orderBy=client et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage()
    const rows = await table()
    await within(rows).findByText("Eli House")
    fireEvent.click(
      within(rows).getByRole("button", {
        name: new RegExp(TRANSACTION.column.client),
      })
    )
    await waitFor(() =>
      expect(fetchTransactions).toHaveBeenLastCalledWith(
        expect.objectContaining({ orderBy: "client" }),
        expect.anything()
      )
    )
    expect(lastUrl()).toContain("orderBy=client")
  })
})

describe("recherche", () => {
  test("la frappe part vers l'API (`search`), ramène en page 1 et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage("?page=2")
    await table()
    fireEvent.change(
      screen.getByRole("searchbox", { name: TRANSACTION.search.label }),
      { target: { value: "crown" } }
    )
    await waitFor(() =>
      expect(fetchTransactions).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: "crown", page: 1 }),
        expect.anything()
      )
    )
    expect(lastUrl()).toContain("search=crown")
    expect(lastUrl()).not.toContain("page=")
  })
})

// Le panneau « Filtres » : le bouton (qui annonce le nombre de filtres actifs), puis ses listes. Le secteur, le type
// et le statut sont des menus à choix multiple, la catégorie un menu à choix unique.
const openFilters = () =>
  fireEvent.click(
    screen.getByRole("button", {
      name: new RegExp(`^${TRANSACTION.filter.button}`),
    })
  )
const menu = (label: string) => screen.findByRole("combobox", { name: label })
// Ouvre un menu une fois ses choix chargés (inactif tant qu'ils chargent).
async function openMenu(label: string) {
  const trigger = await menu(label)
  await waitFor(() => expect(trigger).toBeEnabled())
  press(trigger)
  return trigger
}
const pick = (name: string) => press(screen.getByRole("option", { name }))
const optionNames = () =>
  screen.getAllByRole("option").map((option) => option.textContent)
const apply = () =>
  fireEvent.click(
    screen.getByRole("button", { name: TRANSACTION.filter.apply })
  )
const reset = () =>
  fireEvent.click(
    screen.getByRole("button", { name: TRANSACTION.filter.reset })
  )

const STATUS_LABELS = TRANSACTION_STATUSES.map(
  (status) => TRANSACTION.status[status]
)

describe("filtres", () => {
  test("ceux de l'URL partent en paramètres, et le bouton dit combien sont actifs", async () => {
    renderPage(
      "?statuses=terminated&categoryId=cat-1&transactionTypeIds=t2&zoneIds=zone-nord"
    )
    await table()
    expect(fetchTransactions).toHaveBeenCalledWith(
      expect.objectContaining({
        statuses: ["terminated"],
        categoryId: "cat-1",
        transactionTypeIds: ["t2"],
        zoneIds: ["zone-nord"],
      }),
      expect.anything()
    )
    expect(
      screen.getByRole("button", {
        name: new RegExp(
          `${TRANSACTION.filter.button}${TRANSACTION.filter.active(4)}`
        ),
      })
    ).toBeInTheDocument()
  })

  test("plusieurs valeurs d'une même liste partent ensemble et comptent pour un seul filtre", async () => {
    renderPage(
      "?statuses=ongoing,terminated&transactionTypeIds=t1,t2&zoneIds=zone-nord,none"
    )
    await table()
    expect(fetchTransactions).toHaveBeenCalledWith(
      expect.objectContaining({
        statuses: ["ongoing", "terminated"],
        transactionTypeIds: ["t1", "t2"],
        zoneIds: ["zone-nord", "none"],
      }),
      expect.anything()
    )
    expect(
      screen.getByRole("button", {
        name: new RegExp(
          `${TRANSACTION.filter.button}${TRANSACTION.filter.active(3)}`
        ),
      })
    ).toBeInTheDocument()
  })

  test("sans filtre, aucun nombre et aucun paramètre de filtre dans la requête", async () => {
    renderPage()
    await table()
    expect(
      screen.getByRole("button", { name: TRANSACTION.filter.button })
    ).toBeInTheDocument()
    const query = fetchTransactions.mock.lastCall?.[0] ?? {}
    for (const key of [
      "statuses",
      "transactionTypeIds",
      "zoneIds",
      "categoryId",
    ]) {
      expect(query).not.toHaveProperty(key)
    }
  })

  test("le panneau : catégorie, puis secteur au-dessus du type, puis statut", async () => {
    renderPage()
    await table()
    openFilters()
    await menu(TRANSACTION.filter.status.label)
    const labels: string[] = [
      TRANSACTION.filter.category.label,
      TRANSACTION.filter.zone.label,
      TRANSACTION.filter.type.label,
      TRANSACTION.filter.status.label,
    ]
    // Le panneau seul : la pagination du tableau a aussi son menu.
    expect(
      screen
        .getAllByRole("combobox")
        .map((trigger) => trigger.getAttribute("aria-label") ?? "")
        .filter((name) => labels.includes(name))
    ).toEqual(labels)
  })

  test("la catégorie est un choix unique (« Toutes… » en premier) ; secteur, type et statut ont chacun leurs choix, sans « Tous… »", async () => {
    renderPage()
    await table()
    openFilters()

    await openMenu(TRANSACTION.filter.category.label)
    expect(optionNames()).toEqual([
      TRANSACTION.filter.category.all,
      "Appartement",
      "Entrepôt",
    ])
    // Un choix unique se ferme au choix, sans fermer le panneau.
    pick(TRANSACTION.filter.category.all)

    await openMenu(TRANSACTION.filter.zone.label)
    expect(optionNames()).toEqual([TRANSACTION.filter.zone.none, "Nord", "Sud"])

    await openMenu(TRANSACTION.filter.type.label)
    expect(optionNames()).toEqual(["Location LS", "Ventes LS"])

    await openMenu(TRANSACTION.filter.status.label)
    expect(optionNames()).toEqual(STATUS_LABELS)
  })

  test("le bouton de chaque liste écrit « Tous… » sans choix, le choix s'il n'y en a qu'un, le premier et « +n » sinon", async () => {
    renderPage("?zoneIds=zone-sud&statuses=terminated,ongoing")
    await table()
    openFilters()
    expect(await menu(TRANSACTION.filter.zone.label)).toHaveTextContent("Sud")
    expect(await menu(TRANSACTION.filter.status.label)).toHaveTextContent(
      `${TRANSACTION.status.terminated} +1`
    )
    expect(await menu(TRANSACTION.filter.type.label)).toHaveTextContent(
      TRANSACTION.filter.type.all
    )
  })

  test("cocher plusieurs statuts puis « Appliquer » filtre, ramène en page 1 et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage("?page=2")
    await table()
    openFilters()
    await openMenu(TRANSACTION.filter.status.label)
    pick(TRANSACTION.status.terminated)
    pick(TRANSACTION.status.ongoing)
    // Un brouillon : rien ne part tant que « Appliquer » n'est pas cliqué.
    expect(fetchTransactions.mock.lastCall?.[0]).not.toHaveProperty("statuses")
    apply()

    await waitFor(() =>
      expect(fetchTransactions).toHaveBeenLastCalledWith(
        expect.objectContaining({
          statuses: ["terminated", "ongoing"],
          page: 1,
        }),
        expect.anything()
      )
    )
    expect(lastUrl()).toContain("statuses=terminated")
    expect(lastUrl()).toContain("ongoing")
    expect(lastUrl()).not.toContain("page=")
  })

  test("cocher plusieurs secteurs (dont « Sans secteur ») puis « Appliquer » filtre et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage()
    await table()
    openFilters()
    await openMenu(TRANSACTION.filter.zone.label)
    pick(TRANSACTION.filter.zone.none)
    pick("Nord")
    apply()

    await waitFor(() =>
      expect(fetchTransactions).toHaveBeenLastCalledWith(
        expect.objectContaining({ zoneIds: ["none", "zone-nord"] }),
        expect.anything()
      )
    )
    expect(lastUrl()).toContain("zoneIds=none")
    expect(lastUrl()).toContain("zone-nord")
  })

  test("cocher plusieurs types puis « Appliquer » filtre et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage()
    await table()
    openFilters()
    await openMenu(TRANSACTION.filter.type.label)
    pick("Location LS")
    pick("Ventes LS")
    apply()

    await waitFor(() =>
      expect(fetchTransactions).toHaveBeenLastCalledWith(
        expect.objectContaining({ transactionTypeIds: ["t1", "t2"] }),
        expect.anything()
      )
    )
    expect(lastUrl()).toContain("transactionTypeIds=t1")
  })

  test("décocher le dernier choix d'une liste puis « Appliquer » retire son filtre", async () => {
    const { lastUrl } = renderPage("?zoneIds=zone-sud")
    await table()
    openFilters()
    await openMenu(TRANSACTION.filter.zone.label)
    pick("Sud")
    apply()
    await waitFor(() => expect(lastUrl()).not.toContain("zoneIds"))
    await waitFor(() =>
      expect(fetchTransactions.mock.lastCall?.[0]).not.toHaveProperty("zoneIds")
    )
  })

  test("« Réinitialiser » vide toutes les listes du brouillon sans l'appliquer", async () => {
    renderPage(
      "?statuses=terminated&zoneIds=zone-nord&transactionTypeIds=t2&categoryId=cat-1"
    )
    await table()
    openFilters()
    const status = await menu(TRANSACTION.filter.status.label)
    expect(status).toHaveTextContent(TRANSACTION.status.terminated)
    reset()
    expect(status).toHaveTextContent(TRANSACTION.filter.status.all)
    expect(await menu(TRANSACTION.filter.zone.label)).toHaveTextContent(
      TRANSACTION.filter.zone.all
    )
    expect(await menu(TRANSACTION.filter.type.label)).toHaveTextContent(
      TRANSACTION.filter.type.all
    )
    expect(await menu(TRANSACTION.filter.category.label)).toHaveTextContent(
      TRANSACTION.filter.category.all
    )
    // Pas appliqué : la requête garde les filtres de l'URL.
    expect(fetchTransactions).toHaveBeenLastCalledWith(
      expect.objectContaining({
        statuses: ["terminated"],
        zoneIds: ["zone-nord"],
      }),
      expect.anything()
    )
  })

  test("sans le droit de lire les secteurs, la liste n'est pas proposée mais les autres filtres le sont", async () => {
    fetchZones.mockRejectedValue(new Forbidden("Accès refusé."))
    renderPage()
    await table()
    openFilters()
    expect(await menu(TRANSACTION.filter.status.label)).toBeInTheDocument()
    await waitFor(() => expect(fetchZones).toHaveBeenCalled())
    expect(
      screen.queryByRole("combobox", { name: TRANSACTION.filter.zone.label })
    ).not.toBeInTheDocument()
  })
})

describe("états", () => {
  test("aucune location ni vente : l'état vide l'explique", async () => {
    fetchTransactions.mockResolvedValue(page([]) as never)
    renderPage()
    expect(await screen.findByText(TRANSACTION.empty.title)).toBeInTheDocument()
  })

  test("une recherche sans résultat : « Effacer la recherche et les filtres » vide l'URL", async () => {
    fetchTransactions.mockResolvedValue(page([]) as never)
    const { lastUrl } = renderPage("?search=zzz&statuses=missing")
    expect(
      await screen.findByText(TRANSACTION.empty.searchTitle)
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: TRANSACTION.empty.resetFilters })
    )
    await waitFor(() => expect(lastUrl()).toBe(""))
  })

  test("un chargement en échec propose de réessayer", async () => {
    fetchTransactions.mockRejectedValueOnce(new Error("réseau"))
    renderPage()
    const retry = await screen.findByRole("button", {
      name: LIST.error.retry,
    })
    fireEvent.click(retry)
    expect(
      await within(await table()).findByText("Eli House")
    ).toBeInTheDocument()
  })
})

describe("droits", () => {
  test("sans le droit de suppression ni de modification : ni cases, ni menu d'actions", async () => {
    renderPage("", { ...ALL, canUpdate: false, canDelete: false })
    const rows = await table()
    await within(rows).findByText("Eli House")
    expect(within(rows).queryAllByRole("checkbox")).toHaveLength(0)
    expect(
      within(rows).queryByRole("button", {
        name: new RegExp(LIST.table.actions),
      })
    ).not.toBeInTheDocument()
  })

  test("avec le droit, chaque ligne a son menu « ⋮ » et sa case", async () => {
    renderPage()
    const rows = await table()
    await within(rows).findByText("Eli House")
    expect(within(rows).getAllByRole("checkbox").length).toBeGreaterThan(0)
    expect(
      within(rows).getAllByRole("button", {
        name: new RegExp(LIST.table.actions),
      })
    ).toHaveLength(2)
  })
})

describe("suppression", () => {
  test("cocher une ligne ouvre la barre d'actions groupées avec « Supprimer »", async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Appart Lesters — Clarck Allen`,
      })
    )
    expect(await screen.findByText(/1\s+sélectionné$/)).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: TRANSACTION.button.deleteMany })
    ).toBeInTheDocument()
  })

  test("une ligne : confirmation avec le bien et le client, puis la route de l'élément et la liste rechargée", async () => {
    removeOne.mockResolvedValue(undefined)
    const { invalidate } = renderPage()
    const rows = await table()
    const row = (await within(rows).findByText("Eli House")).closest("tr")!
    fireEvent.click(
      within(row).getByRole("button", { name: new RegExp(LIST.table.actions) })
    )
    fireEvent.click(
      await screen.findByRole("menuitem", {
        name: TRANSACTION.rowAction.delete,
      })
    )

    const confirmation = await screen.findByRole("alertdialog")
    expect(confirmation).toHaveTextContent(TRANSACTION.dialog.deleteTitle)
    expect(confirmation).toHaveTextContent("Eli House — Mitch Crown")
    // Rien n'est supprimé d'avance.
    expect(removeOne).not.toHaveBeenCalled()

    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: TRANSACTION.button.delete,
      })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: TRANSACTION.success.delete,
      })
    )
    expect(removeOne).toHaveBeenCalledWith("s1")
    expect(removeMany).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: TRANSACTIONS.collection,
    })
  })

  test("plusieurs lignes : la route de la collection, le nombre dans le titre, et la sélection se vide", async () => {
    removeMany.mockResolvedValue({ success: ["s1", "s2"], fail: [] })
    renderPage()
    const rows = await table()
    await within(rows).findByText("Eli House")
    for (const label of [
      "Eli House — Mitch Crown",
      "Appart Lesters — Clarck Allen",
    ]) {
      fireEvent.click(
        screen.getByRole("checkbox", {
          name: `${LIST.table.selectRow} ${label}`,
        })
      )
    }
    fireEvent.click(
      await screen.findByRole("button", {
        name: TRANSACTION.button.deleteMany,
      })
    )

    const confirmation = await screen.findByRole("alertdialog")
    expect(confirmation).toHaveTextContent("Supprimer 2 locations ou ventes ?")
    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: TRANSACTION.button.delete,
      })
    )
    await waitFor(() => expect(removeMany).toHaveBeenCalledWith(["s1", "s2"]))
    await waitFor(() =>
      expect(screen.queryByText(/sélectionnés?$/)).not.toBeInTheDocument()
    )
    expect(toast.success).toHaveBeenCalledWith({
      title: TRANSACTION.success.deleteMany,
    })
  })

  test("un échec partiel : avertissement avec les raisons, la sélection reste", async () => {
    removeMany.mockResolvedValue({
      success: ["s1"],
      fail: [{ id: "s2", reason: "Location ou vente introuvable." }],
    })
    renderPage()
    await table()
    for (const label of [
      "Eli House — Mitch Crown",
      "Appart Lesters — Clarck Allen",
    ]) {
      fireEvent.click(
        await screen.findByRole("checkbox", {
          name: `${LIST.table.selectRow} ${label}`,
        })
      )
    }
    fireEvent.click(
      await screen.findByRole("button", {
        name: TRANSACTION.button.deleteMany,
      })
    )
    const confirmation = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: TRANSACTION.button.delete,
      })
    )
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: TRANSACTION.partial.deleteMany,
        description: "Location ou vente introuvable.",
      })
    )
  })

  test("un échec de l'API : toast d'erreur avec son message, la fenêtre reste ouverte", async () => {
    removeOne.mockRejectedValue(new NotFound("Location ou vente introuvable."))
    renderPage()
    const rows = await table()
    const row = (await within(rows).findByText("Eli House")).closest("tr")!
    fireEvent.click(
      within(row).getByRole("button", { name: new RegExp(LIST.table.actions) })
    )
    fireEvent.click(
      await screen.findByRole("menuitem", {
        name: TRANSACTION.rowAction.delete,
      })
    )
    const confirmation = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: TRANSACTION.button.delete,
      })
    )
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: TRANSACTION.error.delete,
        description: "Location ou vente introuvable.",
      })
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })
})

describe("changement de statut", () => {
  const statusButton = (name: string, status: string) =>
    screen.findByRole("button", {
      name: TRANSACTION.statusButton(name, status),
    })
  const choice = (dialog: HTMLElement, label: string) =>
    within(dialog).getByRole("radio", { name: new RegExp(label) })
  const apply = (dialog: HTMLElement) =>
    within(dialog).getByRole("button", { name: TRANSACTION.button.apply })

  // La sélection multiple choisit son statut dans un menu déroulant.
  const statusMenu = (dialog: HTMLElement) =>
    within(dialog).getByRole("combobox", {
      name: TRANSACTION.statusDialog.label,
    })
  async function pickInMenu(dialog: HTMLElement, label: string) {
    press(statusMenu(dialog))
    press(await screen.findByRole("option", { name: new RegExp(label) }))
  }

  async function selectBoth() {
    for (const label of [
      "Eli House — Mitch Crown",
      "Appart Lesters — Clarck Allen",
    ]) {
      fireEvent.click(
        await screen.findByRole("checkbox", {
          name: `${LIST.table.selectRow} ${label}`,
        })
      )
    }
    fireEvent.click(
      await screen.findByRole("button", {
        name: TRANSACTION.button.setStatus,
      })
    )
    return screen.findByRole("dialog", {
      name: TRANSACTION.statusDialog.manyTitle(2),
    })
  }

  test("un clic sur la pastille : le statut actuel est coché, « Appliquer » attend un autre statut", async () => {
    updateOne.mockResolvedValue(transaction({ status: "missing" }))
    const { invalidate } = renderPage()
    fireEvent.click(
      await statusButton("Eli House — Mitch Crown", TRANSACTION.status.ongoing)
    )

    const dialog = await screen.findByRole("dialog", {
      name: TRANSACTION.statusDialog.title,
    })
    expect(dialog).toHaveTextContent("Eli House — Mitch Crown")
    expect(within(dialog).getAllByRole("radio")).toHaveLength(
      TRANSACTION_STATUSES.length
    )
    expect(choice(dialog, TRANSACTION.status.ongoing)).toBeChecked()
    expect(apply(dialog)).toBeDisabled()

    press(choice(dialog, TRANSACTION.status.missing))
    // Rien n'est changé avant « Appliquer ».
    expect(updateOne).not.toHaveBeenCalled()
    fireEvent.click(apply(dialog))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: TRANSACTION.success.update,
      })
    )
    expect(updateOne).toHaveBeenCalledWith("s1", { status: "missing" })
    expect(setStatusMany).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: TRANSACTIONS.collection,
    })
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("un échec sur une ligne : toast d'erreur, la fenêtre reste ouverte avec le choix", async () => {
    updateOne.mockRejectedValue(new NotFound("Location ou vente introuvable."))
    renderPage()
    fireEvent.click(
      await statusButton("Eli House — Mitch Crown", TRANSACTION.status.ongoing)
    )
    const dialog = await screen.findByRole("dialog")
    press(choice(dialog, TRANSACTION.status.deceased))
    fireEvent.click(apply(dialog))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: TRANSACTION.error.update,
        description: "Location ou vente introuvable.",
      })
    )
    expect(choice(dialog, TRANSACTION.status.deceased)).toBeChecked()
  })

  test("sélection aux statuts différents : menu déroulant vide, un seul appel groupé, la sélection se vide", async () => {
    setStatusMany.mockResolvedValue({ success: ["s1", "s2"], fail: [] })
    renderPage()
    const dialog = await selectBoth()

    // Un menu déroulant, pas la liste à choix unique de la pastille.
    expect(within(dialog).queryByRole("radio")).not.toBeInTheDocument()
    expect(statusMenu(dialog)).toHaveTextContent(
      TRANSACTION.statusDialog.placeholder
    )
    expect(apply(dialog)).toBeDisabled()
    await pickInMenu(dialog, TRANSACTION.status.investigation)
    expect(statusMenu(dialog)).toHaveTextContent(
      TRANSACTION.status.investigation
    )
    fireEvent.click(apply(dialog))

    await waitFor(() =>
      expect(setStatusMany).toHaveBeenCalledWith({
        ids: ["s1", "s2"],
        status: "investigation",
      })
    )
    await waitFor(() =>
      expect(screen.queryByText(/sélectionnés?$/)).not.toBeInTheDocument()
    )
    expect(updateOne).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: TRANSACTION.success.setStatusMany,
    })
  })

  test("un échec partiel : avertissement avec les raisons, la sélection reste", async () => {
    setStatusMany.mockResolvedValue({
      success: ["s1"],
      fail: [{ id: "s2", reason: "Location ou vente introuvable." }],
    })
    renderPage()
    const dialog = await selectBoth()
    await pickInMenu(dialog, TRANSACTION.status.deceased)
    fireEvent.click(apply(dialog))

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: TRANSACTION.partial.setStatusMany,
        description: "Location ou vente introuvable.",
      })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(screen.getByText(/2\s+sélectionnés$/)).toBeInTheDocument()
  })

  test("sélection au même statut : le menu part de lui, « Appliquer » attend un autre", async () => {
    fetchTransactions.mockResolvedValue(
      page(
        TRANSACTIONS_DATA.map((item) => ({
          ...item,
          status: "ongoing" as const,
        }))
      ) as Awaited<ReturnType<typeof fetchTransactionCollectionApi>>
    )
    renderPage()
    const dialog = await selectBoth()
    expect(statusMenu(dialog)).toHaveTextContent(TRANSACTION.status.ongoing)
    expect(apply(dialog)).toBeDisabled()

    press(statusMenu(dialog))
    expect(
      await screen.findByRole("option", {
        name: new RegExp(TRANSACTION.status.ongoing),
      })
    ).toHaveTextContent(TRANSACTION.statusDialog.current)
    press(
      screen.getByRole("option", {
        name: new RegExp(TRANSACTION.status.terminated),
      })
    )
    expect(apply(dialog)).toBeEnabled()
  })

  test("sans le droit de modifier : la pastille n'est pas cliquable, pas d'action groupée", async () => {
    renderPage("", { ...ALL, canUpdate: false })
    const rows = await table()
    await within(rows).findByText("Eli House")
    expect(
      within(rows).queryByRole("button", { name: /Changer le statut/ })
    ).not.toBeInTheDocument()
    expect(
      within(rows).getByText(TRANSACTION.status.ongoing)
    ).toBeInTheDocument()
    fireEvent.click(within(rows).getAllByRole("checkbox")[1])
    await screen.findByText(/1\s+sélectionné$/)
    expect(
      screen.queryByRole("button", { name: TRANSACTION.button.setStatus })
    ).not.toBeInTheDocument()
  })

  test("avec le seul droit de modifier : cases et « Changer le statut », sans « Supprimer »", async () => {
    renderPage("", { ...ALL, canDelete: false })
    const rows = await table()
    await within(rows).findByText("Eli House")
    fireEvent.click(within(rows).getAllByRole("checkbox")[1])
    expect(
      await screen.findByRole("button", {
        name: TRANSACTION.button.setStatus,
      })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: TRANSACTION.button.deleteMany })
    ).not.toBeInTheDocument()
  })
})
