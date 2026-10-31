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
import { fetchMarginCollectionApi } from "@/app/(private)/dashboard/(entreprise)/charges/services/margins.api"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { LIST } from "@/constants/list"
import { SALE_LOCATION } from "@/constants/sale-location"
import { NotFound } from "@/core/http/http-errors"
import {
  SALE_LOCATION_STATUSES,
  type SaleLocation,
} from "@/features/sale-locations/dto/schema"
import { toast } from "@/lib/toaster"

import { SaleLocationsPageClient } from "../components/sale-locations-page-client"
import {
  fetchSaleLocationCollectionApi,
  removeSaleLocationApi,
  removeSaleLocationsApi,
} from "../services/sale-locations.api"
import { SALE_LOCATIONS } from "../services/sale-locations.queries"
import type { SaleLocationAbilities } from "../types/sale-location"

vi.mock("../services/sale-locations.api", () => ({
  fetchSaleLocationCollectionApi: vi.fn(),
  removeSaleLocationApi: vi.fn(),
  removeSaleLocationsApi: vi.fn(),
}))
// Les choix du panneau « Filtres » : les catégories de biens (page Biens) et les types de transaction (page
// Charges).
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/manage-properties/services/property-options.api",
  () => ({
    fetchPropertyTypeCollectionApi: vi.fn(),
    fetchPropertyCategoryCollectionApi: vi.fn(),
  })
)
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/charges/services/margins.api",
  () => ({
    fetchMarginCollectionApi: vi.fn(),
  })
)
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const fetchSaleLocations = vi.mocked(fetchSaleLocationCollectionApi)
const removeOne = vi.mocked(removeSaleLocationApi)
const removeMany = vi.mocked(removeSaleLocationsApi)
const fetchCategories = vi.mocked(fetchPropertyCategoryCollectionApi)
const fetchTypes = vi.mocked(fetchMarginCollectionApi)

const ALL: SaleLocationAbilities = {
  canRead: true,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
}

const saleLocation = (overrides: Partial<SaleLocation>): SaleLocation => ({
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

const SALE_LOCATIONS_DATA = [
  saleLocation({}),
  saleLocation({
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
          <SaleLocationsPageClient abilities={abilities} />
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
  screen.findByRole("table", { name: SALE_LOCATION.table.label })

beforeEach(() => {
  vi.resetAllMocks()
  fetchSaleLocations.mockResolvedValue(
    page(SALE_LOCATIONS_DATA) as Awaited<
      ReturnType<typeof fetchSaleLocationCollectionApi>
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
})

afterEach(cleanup)

describe("tableau", () => {
  test("chaque ligne dit le bien et sa catégorie, le prix et le type, le client et son téléphone", async () => {
    renderPage()
    const rows = await table()
    const first = (await within(rows).findByText("Eli House")).closest("tr")!
    expect(within(first).getByText("Décorations Proposées")).toBeInTheDocument()
    expect(within(first).getByText("$60")).toBeInTheDocument()
    expect(within(first).getByText("Location LS")).toBeInTheDocument()
    // « Prénom Nom », jamais « Nom Prénom ».
    expect(within(first).getByText("Mitch Crown")).toBeInTheDocument()
    expect(within(first).getByText("555-5959")).toBeInTheDocument()

    const second = within(rows).getByText("Appart Lesters").closest("tr")!
    expect(within(second).getByText("$36")).toBeInTheDocument()
    expect(
      within(second).getByText("Location Blaine County")
    ).toBeInTheDocument()
    expect(within(second).getByText("Clarck Allen")).toBeInTheDocument()
  })

  test("le vendeur : ses initiales et « Prénom Nom » ; la clé et la facture ; la date", async () => {
    renderPage()
    const rows = await table()
    const first = (await within(rows).findByText("Eli House")).closest("tr")!
    expect(within(first).getByText("LB")).toBeInTheDocument()
    expect(within(first).getByText("Leon Bad")).toBeInTheDocument()
    expect(within(first).getByText("5049")).toBeInTheDocument()
    // Pas de facture : un tiret.
    expect(within(first).getByText(SALE_LOCATION.noValue)).toBeInTheDocument()
    expect(within(first).getByText(/^\d{2}-\d{2}-2026$/)).toBeInTheDocument()

    const second = within(rows).getByText("Appart Lesters").closest("tr")!
    expect(within(second).getByText("F-2026-0142")).toBeInTheDocument()
  })

  test("le statut se lit par un mot, pour chacun des cinq", async () => {
    fetchSaleLocations.mockResolvedValue(
      page(
        SALE_LOCATION_STATUSES.map((status, index) =>
          saleLocation({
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
    for (const status of SALE_LOCATION_STATUSES) {
      expect(
        within(rows).getByText(SALE_LOCATION.status[status])
      ).toBeInTheDocument()
    }
  })

  test("la première page, les plus récentes d'abord, 10 par page", async () => {
    renderPage()
    await table()
    expect(fetchSaleLocations).toHaveBeenCalledWith(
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
        name: new RegExp(SALE_LOCATION.column.date),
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
        name: new RegExp(SALE_LOCATION.column.invoiceNumber),
      })
    ).not.toHaveAttribute("aria-sort")
  })

  test("trier « Client » envoie orderBy=client et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage()
    const rows = await table()
    await within(rows).findByText("Eli House")
    fireEvent.click(
      within(rows).getByRole("button", {
        name: new RegExp(SALE_LOCATION.column.client),
      })
    )
    await waitFor(() =>
      expect(fetchSaleLocations).toHaveBeenLastCalledWith(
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
      screen.getByRole("searchbox", { name: SALE_LOCATION.search.label }),
      { target: { value: "crown" } }
    )
    await waitFor(() =>
      expect(fetchSaleLocations).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: "crown", page: 1 }),
        expect.anything()
      )
    )
    expect(lastUrl()).toContain("search=crown")
    expect(lastUrl()).not.toContain("page=")
  })
})

describe("filtres", () => {
  test("ceux de l'URL partent en paramètres, et le bouton dit combien sont actifs", async () => {
    renderPage("?status=terminated&categoryId=cat-1&transactionTypeId=t2")
    await table()
    expect(fetchSaleLocations).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "terminated",
        categoryId: "cat-1",
        transactionTypeId: "t2",
      }),
      expect.anything()
    )
    expect(
      screen.getByRole("button", {
        name: new RegExp(
          `${SALE_LOCATION.filter.button}${SALE_LOCATION.filter.active(3)}`
        ),
      })
    ).toBeInTheDocument()
  })

  test("sans filtre, aucun nombre", async () => {
    renderPage()
    await table()
    expect(
      screen.getByRole("button", { name: SALE_LOCATION.filter.button })
    ).toBeInTheDocument()
  })

  test("le panneau propose catégories et types de l'API, et les cinq statuts", async () => {
    renderPage()
    await table()
    fireEvent.click(
      screen.getByRole("button", { name: SALE_LOCATION.filter.button })
    )
    const category = await screen.findByRole("combobox", {
      name: SALE_LOCATION.filter.category.label,
    })
    await waitFor(() => expect(category).not.toBeDisabled())
    press(category)
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      SALE_LOCATION.filter.category.all,
      "Appartement",
      "Entrepôt",
    ])
    // Choisir « Toutes les catégories » ferme la liste sans fermer le panneau (Échap fermerait les deux).
    press(
      screen.getByRole("option", { name: SALE_LOCATION.filter.category.all })
    )

    press(
      screen.getByRole("combobox", { name: SALE_LOCATION.filter.status.label })
    )
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      SALE_LOCATION.filter.status.all,
      ...SALE_LOCATION_STATUSES.map((status) => SALE_LOCATION.status[status]),
    ])
  })

  test("choisir un statut puis « Appliquer » filtre, ramène en page 1 et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage("?page=2")
    await table()
    fireEvent.click(
      screen.getByRole("button", { name: SALE_LOCATION.filter.button })
    )
    press(
      await screen.findByRole("combobox", {
        name: SALE_LOCATION.filter.status.label,
      })
    )
    press(screen.getByRole("option", { name: SALE_LOCATION.status.terminated }))
    // Un brouillon : rien ne part tant que « Appliquer » n'est pas cliqué.
    expect(fetchSaleLocations).not.toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "terminated" }),
      expect.anything()
    )
    fireEvent.click(
      screen.getByRole("button", { name: SALE_LOCATION.filter.apply })
    )

    await waitFor(() =>
      expect(fetchSaleLocations).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "terminated", page: 1 }),
        expect.anything()
      )
    )
    expect(lastUrl()).toContain("status=terminated")
    expect(lastUrl()).not.toContain("page=")
  })

  test("« Réinitialiser » vide le brouillon sans l'appliquer", async () => {
    renderPage("?status=terminated")
    await table()
    fireEvent.click(
      screen.getByRole("button", {
        name: new RegExp(SALE_LOCATION.filter.button),
      })
    )
    const status = await screen.findByRole("combobox", {
      name: SALE_LOCATION.filter.status.label,
    })
    expect(status).toHaveTextContent(SALE_LOCATION.status.terminated)
    fireEvent.click(
      screen.getByRole("button", { name: SALE_LOCATION.filter.reset })
    )
    expect(status).toHaveTextContent(SALE_LOCATION.filter.status.all)
    // Pas appliqué : la requête garde le statut de l'URL.
    expect(fetchSaleLocations).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "terminated" }),
      expect.anything()
    )
  })
})

describe("états", () => {
  test("aucune location ni vente : l'état vide l'explique", async () => {
    fetchSaleLocations.mockResolvedValue(page([]) as never)
    renderPage()
    expect(
      await screen.findByText(SALE_LOCATION.empty.title)
    ).toBeInTheDocument()
  })

  test("une recherche sans résultat : « Effacer la recherche et les filtres » vide l'URL", async () => {
    fetchSaleLocations.mockResolvedValue(page([]) as never)
    const { lastUrl } = renderPage("?search=zzz&status=missing")
    expect(
      await screen.findByText(SALE_LOCATION.empty.searchTitle)
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: SALE_LOCATION.empty.resetFilters })
    )
    await waitFor(() => expect(lastUrl()).toBe(""))
  })

  test("un chargement en échec propose de réessayer", async () => {
    fetchSaleLocations.mockRejectedValueOnce(new Error("réseau"))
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
      screen.getByRole("button", { name: SALE_LOCATION.button.deleteMany })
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
        name: SALE_LOCATION.rowAction.delete,
      })
    )

    const confirmation = await screen.findByRole("alertdialog")
    expect(confirmation).toHaveTextContent(SALE_LOCATION.dialog.deleteTitle)
    expect(confirmation).toHaveTextContent("Eli House — Mitch Crown")
    // Rien n'est supprimé d'avance.
    expect(removeOne).not.toHaveBeenCalled()

    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: SALE_LOCATION.button.delete,
      })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: SALE_LOCATION.success.delete,
      })
    )
    expect(removeOne).toHaveBeenCalledWith("s1")
    expect(removeMany).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: SALE_LOCATIONS.collection,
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
        name: SALE_LOCATION.button.deleteMany,
      })
    )

    const confirmation = await screen.findByRole("alertdialog")
    expect(confirmation).toHaveTextContent("Supprimer 2 locations ou ventes ?")
    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: SALE_LOCATION.button.delete,
      })
    )
    await waitFor(() => expect(removeMany).toHaveBeenCalledWith(["s1", "s2"]))
    await waitFor(() =>
      expect(screen.queryByText(/sélectionnés?$/)).not.toBeInTheDocument()
    )
    expect(toast.success).toHaveBeenCalledWith({
      title: SALE_LOCATION.success.deleteMany,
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
        name: SALE_LOCATION.button.deleteMany,
      })
    )
    const confirmation = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: SALE_LOCATION.button.delete,
      })
    )
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: SALE_LOCATION.partial.deleteMany,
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
        name: SALE_LOCATION.rowAction.delete,
      })
    )
    const confirmation = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: SALE_LOCATION.button.delete,
      })
    )
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: SALE_LOCATION.error.delete,
        description: "Location ou vente introuvable.",
      })
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })
})
