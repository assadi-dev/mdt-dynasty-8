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

import { fetchClientCollectionApi } from "@/app/(private)/dashboard/(agence)/clients/services/clients.api"
import { fetchPropertyOptionsApi } from "@/app/(private)/dashboard/(entreprise)/properties/services/properties.api"
import { fetchPropertyCategoryCollectionApi } from "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.api"
import { fetchMarginCollectionApi } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/margins.api"
import { fetchTaxCollectionApi } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/taxes.api"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { LIST } from "@/constants/list"
import { PROPERTY_FALLBACK_IMAGE } from "@/constants/property"
import { TRANSACTION } from "@/constants/transaction"
import { Conflict } from "@/core/http/http-errors"
import type { Transaction } from "@/features/transactions/dto/schema"
import { toast } from "@/lib/toaster"

import { TransactionsPageClient } from "../components/transactions-page-client"
import {
  createTransactionApi,
  fetchTransactionCollectionApi,
  updateTransactionApi,
} from "../services/transactions.api"
import type { TransactionAbilities } from "../types/transaction"

vi.mock("../services/transactions.api", () => ({
  fetchTransactionCollectionApi: vi.fn(),
  createTransactionApi: vi.fn(),
  updateTransactionApi: vi.fn(),
  removeTransactionApi: vi.fn(),
  removeTransactionsApi: vi.fn(),
}))
// Les listes de choix de la fenêtre : clients, biens, catégories, types de transaction et taxes.
vi.mock(
  "@/app/(private)/dashboard/(agence)/clients/services/clients.api",
  () => ({
    fetchClientCollectionApi: vi.fn(),
  })
)
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/properties/services/properties.api",
  () => ({
    fetchPropertyOptionsApi: vi.fn(),
  })
)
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
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/taxes.api",
  () => ({
    fetchTaxCollectionApi: vi.fn(),
  })
)
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const fetchTransactions = vi.mocked(fetchTransactionCollectionApi)
const create = vi.mocked(createTransactionApi)
const update = vi.mocked(updateTransactionApi)
const fetchClients = vi.mocked(fetchClientCollectionApi)
const fetchProperties = vi.mocked(fetchPropertyOptionsApi)
const fetchCategories = vi.mocked(fetchPropertyCategoryCollectionApi)
const fetchTypes = vi.mocked(fetchMarginCollectionApi)
const fetchTaxes = vi.mocked(fetchTaxCollectionApi)

const ALL: TransactionAbilities = {
  canRead: true,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
}

const T = TRANSACTION.form

const MITCH = {
  id: "c1",
  firstName: "Mitch",
  lastName: "Crown",
  phone: "555-5959",
}
const CLARCK = { id: "c2", firstName: "Clarck", lastName: "Allen", phone: "" }

// Un bien de la liste de choix (`GET /property-options`) : en ligne, disponible, sans photo.
const option = (overrides: Record<string, unknown>) => ({
  id: "p1",
  name: "Eli House",
  commercialMode: "both",
  rentalPrice: 60,
  salePrice: 4500,
  isAvailable: true,
  coverUrl: null,
  ...overrides,
})
// Le bien qui accepte la location et la vente.
const ELI_HOUSE = option({})
// Un bien en location seule.
const STUDIO = option({
  id: "p2",
  name: "Studio Vespucci",
  commercialMode: "rental",
  salePrice: 0,
})
// Un bien en ligne mais pas disponible : listé, non choisissable.
const TAKEN = option({ id: "p3", name: "Villa Occupée", isAvailable: false })
// Les biens, groupés par type de propriété.
const OPTION_GROUPS = [
  {
    type: { id: "type-flat", name: "Appartement" },
    properties: [ELI_HOUSE, STUDIO],
  },
  { type: { id: "type-office", name: "Bureau" }, properties: [TAKEN] },
  {
    type: { id: "type-garage", name: "Garage" },
    properties: [option({ id: "p4", name: "Garage Del Perro" })],
  },
]

const RENTAL_TYPE = {
  id: "t-rental",
  name: "Location LS",
  value: 10,
  operator: "increase",
  commercialMode: "rental",
}
const SALE_TYPE = {
  id: "t-sale",
  name: "Ventes LS",
  value: 20,
  operator: "decrease",
  commercialMode: "sale",
}

const SALE_TAX = {
  id: "tax-1",
  name: "Taxe de vente",
  type: "percent",
  value: 7,
  description: "Sur chaque transaction",
}
const LAND_TAX = {
  id: "tax-2",
  name: "Taxe foncière",
  type: "percent",
  value: 3,
  description: null,
}
// Une taxe fixe : 500 $ ajoutés tels quels au prix, quel que soit le prix du bien.
const FEE_TAX = {
  id: "tax-3",
  name: "Frais de dossier",
  type: "fixed",
  value: 500,
  description: "Montant forfaitaire",
}

const SAVED: Transaction = {
  id: "s1",
  client: MITCH,
  property: {
    id: "p1",
    name: "Eli House",
    category: "Appartement",
    type: "Appartement",
  },
  seller: { id: "e1", firstName: "Leon", lastName: "Bad" },
  zone: null,
  transactionTypeId: "t-rental",
  commercialMode: "rental",
  status: "ongoing",
  keyCount: 2,
  keyNumber: "5049",
  invoiceNumber: null,
  basePrice: 60,
  margin: { name: "Location LS", value: 10, operator: "increase" },
  taxes: [],
  total: 66,
  createdAt: new Date("2026-10-06T10:48:00Z"),
  updatedAt: new Date("2026-10-06T10:48:00Z"),
}

const page = <T,>(items: T[]) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 10,
  pageCount: 1,
})

// Les listes de Base UI (Select, Combobox) réagissent aux événements de pointeur complets.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderPage(abilities = ALL) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter hasMemory>
        <ModalProvider>
          <TransactionsPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { invalidate }
}

const dialog = () => screen.findByRole("dialog")
const next = () =>
  fireEvent.click(screen.getByRole("button", { name: TRANSACTION.button.next }))

async function openCreateModal() {
  const view = renderPage()
  fireEvent.click(
    await screen.findByRole("button", { name: TRANSACTION.button.create })
  )
  await dialog()
  return view
}

// Choisit une option dans une liste avec recherche (client, bien).
async function pick(label: string, option: RegExp | string) {
  press(screen.getByRole("combobox", { name: label }))
  press(await screen.findByRole("option", { name: option }))
}

// Ajoute une taxe au champ à choix multiples. La liste reste ouverte après un choix (d'autres peuvent suivre) et
// masque le reste de la fenêtre aux technologies d'assistance : on la referme, comme le fait Échap.
async function pickTax(option: RegExp | string) {
  const field = await screen.findByRole("combobox", { name: T.taxes.label })
  press(field)
  press(await screen.findByRole("option", { name: option }))
  fireEvent.keyDown(field, { key: "Escape" })
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

// L'étape qui s'en va reste un instant dans la page, le temps de son animation de sortie : on attend qu'elle ait
// disparu avant de lire ce que la nouvelle étape affiche (ou n'affiche pas).
async function waitForSummaryOnly() {
  await screen.findByText(T.stepOf(3, 3, T.steps.summary))
  await waitFor(() =>
    expect(
      screen.queryByRole("combobox", { name: T.transactionType.label })
    ).not.toBeInTheDocument()
  )
}

// Choisit une option dans une liste simple (type, statut) et attend qu'elle soit refermée : rouvrir la liste
// pendant sa fermeture la ferme.
async function select(label: string, option: RegExp | string) {
  // Au clavier : Base UI ignore un clic juste après la fermeture de la liste.
  fireEvent.keyDown(screen.getByRole("combobox", { name: label }), {
    key: "ArrowDown",
  })
  press(await screen.findByRole("option", { name: option }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

// Étape 1 remplie : Mitch Crown, Eli House (location et vente), aucune taxe.
async function fillParties(property: RegExp | string = /Eli House/) {
  await pick(T.client.label, /Mitch Crown/)
  await pick(T.property.label, property)
}

beforeEach(() => {
  vi.resetAllMocks()
  fetchTransactions.mockResolvedValue(page([SAVED]) as never)
  fetchClients.mockResolvedValue(page([MITCH, CLARCK]) as never)
  fetchProperties.mockResolvedValue(OPTION_GROUPS as never)
  fetchCategories.mockResolvedValue(
    page([{ id: "cat-1", name: "Appartement" }]) as never
  )
  fetchTypes.mockResolvedValue(page([RENTAL_TYPE, SALE_TYPE]) as never)
  fetchTaxes.mockResolvedValue(page([SALE_TAX, LAND_TAX]) as never)
  create.mockResolvedValue(SAVED)
  update.mockResolvedValue(SAVED)
})

afterEach(cleanup)

describe("bouton « Ajouter »", () => {
  test("ouvre la fenêtre à l'étape 1, avec son sous-titre et aucune taxe choisie", async () => {
    await openCreateModal()

    expect(
      await screen.findByRole("heading", { name: T.createTitle })
    ).toBeInTheDocument()
    expect(
      screen.getByText(T.stepOf(1, 3, T.steps.parties))
    ).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: T.client.label })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: T.property.label })
    ).toBeInTheDocument()
    // Les taxes : un champ à choix multiples, sans aucun jeton à l'ouverture.
    expect(
      await screen.findByRole("combobox", { name: T.taxes.label })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^Retirer / })
    ).not.toBeInTheDocument()
  })

  test("sans le droit de création, le bouton n'existe pas", async () => {
    renderPage({ ...ALL, canCreate: false })
    await screen.findByRole("table", { name: TRANSACTION.table.label })

    expect(
      screen.queryByRole("button", { name: TRANSACTION.button.create })
    ).not.toBeInTheDocument()
  })
})

describe("étape 1 — client, bien et taxes", () => {
  test("« Suivant » sans client ni bien reste sur l'étape et dit ce qui manque", async () => {
    await openCreateModal()

    next()

    expect(await screen.findByText("Choisissez un client.")).toBeInTheDocument()
    expect(screen.getByText("Choisissez un bien.")).toBeInTheDocument()
    expect(
      screen.getByText(T.stepOf(1, 3, T.steps.parties))
    ).toBeInTheDocument()
  })

  test("le client choisi montre son téléphone dessous, en lecture seule", async () => {
    await openCreateModal()

    await pick(T.client.label, /Mitch Crown/)

    expect(
      await screen.findByText(`555-5959 · ${T.client.phone}`)
    ).toBeInTheDocument()
    expect(screen.getByRole("combobox", { name: T.client.label })).toHaveValue(
      "Mitch Crown"
    )
  })

  test("la liste des clients demande les derniers enregistrés d'abord", async () => {
    await openCreateModal()

    await waitFor(() =>
      expect(fetchClients).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: "createdAt",
          orderDirection: "desc",
        }),
        expect.anything()
      )
    )
  })

  test("une recherche part vers l'API pour les clients", async () => {
    await openCreateModal()

    const client = screen.getByRole("combobox", { name: T.client.label })
    press(client)
    // La première page de clients est arrivée : la frappe affine ensuite cette liste.
    await screen.findByRole("option", { name: /Mitch Crown/ })
    fireEvent.change(client, { target: { value: "mit" } })

    await waitFor(() =>
      expect(fetchClients).toHaveBeenCalledWith(
        expect.objectContaining({ search: "mit" }),
        expect.anything()
      )
    )
  })
})

describe("étape 1 — biens en ligne, groupés par type de propriété", () => {
  test("les biens viennent d'une seule requête, groupés par type de propriété dans l'ordre reçu", async () => {
    await openCreateModal()

    press(screen.getByRole("combobox", { name: T.property.label }))
    await screen.findByRole("option", { name: /Eli House/ })

    expect(fetchProperties).toHaveBeenCalledTimes(1)
    expect(
      screen
        .getAllByRole("group")
        .map((group) => group.textContent)
        .filter((text) => /Appartement|Bureau|Garage/.test(text))
        .map((text) => text.match(/Appartement|Bureau|Garage/)![0])
    ).toEqual(["Appartement", "Bureau", "Garage"])
    expect(
      screen.getAllByRole("option").map((item) => item.textContent)
    ).toEqual([
      expect.stringContaining("Eli House"),
      expect.stringContaining("Studio Vespucci"),
      expect.stringContaining("Villa Occupée"),
      expect.stringContaining("Garage Del Perro"),
    ])
  })

  test("un bien en ligne mais indisponible est listé, grisé et non choisissable", async () => {
    await openCreateModal()

    press(screen.getByRole("combobox", { name: T.property.label }))
    const taken = await screen.findByRole("option", { name: /Villa Occupée/ })

    expect(taken).toHaveAttribute("aria-disabled", "true")
    expect(taken).toHaveTextContent(T.property.unavailable)
    press(taken)
    expect(
      screen.getByRole("combobox", { name: T.property.label })
    ).toHaveValue("")
  })

  test("taper filtre la liste chargée, sans nouvelle requête", async () => {
    await openCreateModal()
    const field = screen.getByRole("combobox", { name: T.property.label })

    press(field)
    await screen.findByRole("option", { name: /Eli House/ })
    fireEvent.change(field, { target: { value: "studio" } })

    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(1))
    expect(screen.getByRole("option")).toHaveTextContent("Studio Vespucci")
    expect(fetchProperties).toHaveBeenCalledTimes(1)
  })

  test("sans bien en ligne, la liste le dit", async () => {
    fetchProperties.mockResolvedValue([] as never)
    await openCreateModal()

    press(screen.getByRole("combobox", { name: T.property.label }))

    expect(await screen.findByText(T.property.empty)).toBeInTheDocument()
  })
})

describe("fenêtre à hauteur plafonnée", () => {
  test("une colonne plafonnée à l'écran : le corps défile, la barre d'étapes et le pied restent en place", async () => {
    await openCreateModal()

    const modal = screen.getByRole("dialog")
    const classes = modal.className.split(/\s+/)
    expect(classes).toContain("sm:max-h-[calc(100dvh-2rem)]")
    expect(classes).toContain("flex")
    expect(classes).toContain("flex-col")
    expect(classes).not.toContain("grid")

    const body = modal.querySelector("[data-slot=transaction-form-body]")!
    expect(body.className).toContain("overflow-y-auto")
    // L'étape est dans le corps qui défile ; la barre d'étapes et les boutons n'y sont pas.
    expect(
      within(body as HTMLElement).getByRole("combobox", {
        name: T.client.label,
      })
    ).toBeInTheDocument()
    expect(
      within(body as HTMLElement).queryByRole("navigation")
    ).not.toBeInTheDocument()
    expect(
      within(body as HTMLElement).queryByRole("button", {
        name: TRANSACTION.button.next,
      })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: TRANSACTION.button.next })
    ).toBeInTheDocument()
  })
})

describe("beaucoup de taxes", () => {
  const MANY_TAXES = ["A", "B", "C", "D", "E"].map((letter, index) => ({
    id: `tax-many-${letter}`,
    name: `Taxe ${letter}`,
    type: "percent",
    value: index + 1,
    description: null,
  }))

  test("le champ montre trois jetons puis « +N autres », les taxes cachées restent choisies", async () => {
    fetchTaxes.mockResolvedValue(page(MANY_TAXES) as never)
    await openCreateModal()

    await pickTax(/Taxe A/)
    await pickTax(/Taxe B/)
    await pickTax(/Taxe C/)
    await pickTax(/Taxe D/)
    await pickTax(/Taxe E/)

    expect(
      await screen.findAllByRole("button", { name: /^Retirer / })
    ).toHaveLength(3)
    expect(screen.getByText(T.taxes.more(2))).toBeInTheDocument()
  })

  test("le récapitulatif regroupe quatre taxes sur une ligne, et toutes partent à l'enregistrement", async () => {
    fetchTaxes.mockResolvedValue(page(MANY_TAXES) as never)
    await openCreateModal()
    await fillParties()
    for (const letter of ["A", "B", "C", "D"]) {
      await pickTax(new RegExp(`Taxe ${letter}`))
    }
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))
    await select(T.transactionType.label, /Location LS/)
    await screen.findByText("60 $")
    fireEvent.change(
      screen.getByRole("textbox", { name: /Numéro de la clé/ }),
      { target: { value: "21" } }
    )
    next()
    await waitForSummaryOnly()

    const toggle = screen.getByRole("button", { name: T.summary.taxesGroup(4) })
    expect(toggle).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByText("Taxe A")).not.toBeInTheDocument()
    // Le pied reste en vue : « Enregistrer » ne dépend pas de la hauteur du détail.
    fireEvent.click(
      screen.getByRole("button", { name: TRANSACTION.button.submitCreate })
    )

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          taxIds: ["tax-many-A", "tax-many-B", "tax-many-C", "tax-many-D"],
        })
      )
    )
  })
})

describe("étape 1 — taxes à choix multiples", () => {
  test("chaque taxe choisie devient un jeton ; la croix du jeton la retire", async () => {
    await openCreateModal()

    await pickTax(/Taxe de vente/)
    await pickTax(/Taxe foncière/)

    expect(
      await screen.findByRole("button", {
        name: T.taxes.remove("Taxe de vente"),
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: T.taxes.remove("Taxe foncière") })
    ).toBeInTheDocument()

    press(screen.getByRole("button", { name: T.taxes.remove("Taxe de vente") }))
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: T.taxes.remove("Taxe de vente") })
      ).not.toBeInTheDocument()
    )
    expect(
      screen.getByRole("button", { name: T.taxes.remove("Taxe foncière") })
    ).toBeInTheDocument()
  })

  test("la liste montre le taux de chaque taxe et sa description", async () => {
    await openCreateModal()

    press(await screen.findByRole("combobox", { name: T.taxes.label }))

    const option = await screen.findByRole("option", { name: /Taxe de vente/ })
    expect(option).toHaveTextContent("Sur chaque transaction")
    expect(option).toHaveTextContent("+ 7 %")
  })

  test("une taxe fixe montre son montant en dollars, jamais un pourcentage", async () => {
    fetchTaxes.mockResolvedValue(page([SALE_TAX, FEE_TAX]) as never)
    await openCreateModal()

    press(await screen.findByRole("combobox", { name: T.taxes.label }))

    const fee = await screen.findByRole("option", { name: /Frais de dossier/ })
    expect(fee).toHaveTextContent("Montant forfaitaire")
    expect(fee).toHaveTextContent("+ 500 $")
    expect(fee).not.toHaveTextContent("%")
    // La taxe en pourcentage, à côté, garde le sien.
    expect(
      screen.getByRole("option", { name: /Taxe de vente/ })
    ).toHaveTextContent("+ 7 %")
  })

  test("sans taxe dans Marges et taxes, un message remplace le champ", async () => {
    fetchTaxes.mockResolvedValue(page([]) as never)
    await openCreateModal()

    expect(await screen.findByText(T.taxes.empty)).toBeInTheDocument()
    expect(
      screen.queryByRole("combobox", { name: T.taxes.label })
    ).not.toBeInTheDocument()
  })

  test("les taxes choisies partent dans l'ordre des choix", async () => {
    await openCreateModal()
    await fillParties()
    await pickTax(/Taxe foncière/)
    await pickTax(/Taxe de vente/)
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))
    await select(T.transactionType.label, /Location LS/)
    await screen.findByText("60 $")
    fireEvent.change(
      screen.getByRole("textbox", { name: /Numéro de la clé/ }),
      { target: { value: "21" } }
    )
    next()
    await screen.findByText(T.stepOf(3, 3, T.steps.summary))

    fireEvent.click(
      screen.getByRole("button", { name: TRANSACTION.button.submitCreate })
    )

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ taxIds: ["tax-2", "tax-1"] })
      )
    )
  })
})

describe("étape 2 — transaction", () => {
  test("seuls les types que le bien accepte sont proposés : un bien en location seule exclut les ventes", async () => {
    await openCreateModal()
    await fillParties(/Studio Vespucci/)
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))

    press(screen.getByRole("combobox", { name: T.transactionType.label }))

    const options = await screen.findAllByRole("option")
    expect(options).toHaveLength(1)
    expect(options[0]).toHaveTextContent("Location LS")
  })

  test("choisir un type affiche le prix du bien selon ce type : le loyer d'une location, le prix d'une vente", async () => {
    await openCreateModal()
    await fillParties()
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))

    expect(screen.getByText(T.basePrice.noType)).toBeInTheDocument()

    await select(T.transactionType.label, /Location LS/)
    expect(await screen.findByText("60 $")).toBeInTheDocument()
    expect(screen.getByText(T.basePrice.source.rental)).toBeInTheDocument()

    await select(T.transactionType.label, /Ventes LS/)
    expect(await screen.findByText("4 500 $")).toBeInTheDocument()
    expect(screen.getByText(T.basePrice.source.sale)).toBeInTheDocument()
  })

  test("le prix total suit le type, les taxes et un prix négocié", async () => {
    await openCreateModal()
    await fillParties()
    await pickTax(/Taxe de vente/)
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))
    const total = screen.getByRole("status", { name: T.totalPrice })
    expect(total).toHaveTextContent(TRANSACTION.noValue)

    // 60 + 10 % = 66 $, puis + 7 % = 71 $.
    await select(T.transactionType.label, /Location LS/)
    await waitFor(() => expect(total).toHaveTextContent("71 $"))

    fireEvent.click(screen.getByRole("button", { name: T.basePrice.edit }))
    const price = await screen.findByRole("textbox", {
      name: T.basePrice.inputLabel,
    })
    // 50 + 10 % = 55 $, puis + 7 % = 59 $.
    fireEvent.change(price, { target: { value: "50" } })
    fireEvent.blur(price)
    await waitFor(() => expect(total).toHaveTextContent("59 $"))
  })

  test("« Suivant » sans type ni numéro de clé reste sur l'étape", async () => {
    await openCreateModal()
    await fillParties()
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))

    next()

    expect(
      await screen.findByText("Choisissez un type de transaction.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Saisissez le numéro de la clé.")
    ).toBeInTheDocument()
    expect(
      screen.getByText(T.stepOf(2, 3, T.steps.transaction))
    ).toBeInTheDocument()
  })

  test("« Précédent » revient à l'étape 1 sans rien perdre", async () => {
    await openCreateModal()
    await fillParties()
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))

    fireEvent.click(
      screen.getByRole("button", { name: TRANSACTION.button.previous })
    )

    expect(
      await screen.findByText(T.stepOf(1, 3, T.steps.parties))
    ).toBeInTheDocument()
    expect(screen.getByRole("combobox", { name: T.client.label })).toHaveValue(
      "Mitch Crown"
    )
    expect(
      screen.getByRole("combobox", { name: T.property.label })
    ).toHaveValue("Eli House")
  })

  test("changer de bien pour un bien qui n'accepte plus le type le vide", async () => {
    await openCreateModal()
    await fillParties()
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))
    await select(T.transactionType.label, /Ventes LS/)
    await screen.findByText("4 500 $")

    fireEvent.click(
      screen.getByRole("button", { name: TRANSACTION.button.previous })
    )
    await screen.findByText(T.stepOf(1, 3, T.steps.parties))
    await pick(T.property.label, /Studio Vespucci/)
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))

    expect(screen.getByText(T.basePrice.noType)).toBeInTheDocument()
  })
})

describe("étape 3 et enregistrement", () => {
  async function reachSummary() {
    await openCreateModal()
    await fillParties()
    await pickTax(/Taxe de vente/)
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))
    await select(T.transactionType.label, /Location LS/)
    await screen.findByText("60 $")
    fireEvent.change(
      screen.getByRole("textbox", { name: /Numéro de la clé/ }),
      {
        target: { value: "21" },
      }
    )
    next()
    await waitForSummaryOnly()
  }

  test("le récapitulatif détaille le prix : marge, sous-total, taxe cochée sur le sous-total, total", async () => {
    await reachSummary()

    // 60 $ + 10 % = 66 $ ; la taxe de 7 % se calcule sur 66 $ (4,62 → 5 $) ; total 71 $.
    const modal = within(screen.getByRole("dialog"))
    expect(modal.getByText("Mitch Crown")).toBeInTheDocument()
    // Le récapitulatif ne répète ni le vendeur (toujours l'employé connecté) ni le statut (« En cours » à la création).
    expect(modal.queryByText(/^Vendeur$/i)).not.toBeInTheDocument()
    expect(modal.queryByText(/^Statut$/i)).not.toBeInTheDocument()
    expect(
      modal.queryByText(TRANSACTION.status.ongoing)
    ).not.toBeInTheDocument()
    // Le client et le bien n'ont rien en dessous : ni le téléphone du client, ni le type de la transaction.
    expect(modal.queryByText("555-5959")).not.toBeInTheDocument()
    expect(modal.queryByText("Location LS")).not.toBeInTheDocument()
    expect(modal.getByText("Eli House")).toBeInTheDocument()
    // Restent le client, le bien, les clés et la facture.
    expect(modal.getByText("1 clé · n° 21")).toBeInTheDocument()
    expect(modal.getByText(T.summary.noInvoice)).toBeInTheDocument()
    const price = screen
      .getByRole("heading", { name: T.summary.priceTitle })
      .closest("section")!
    expect(within(price).getByText("60 $")).toBeInTheDocument()
    expect(within(price).getByText("+ 6 $")).toBeInTheDocument()
    expect(within(price).getByText("66 $")).toBeInTheDocument()
    expect(within(price).getByText("Taxe de vente")).toBeInTheDocument()
    expect(within(price).getByText("+ 5 $")).toBeInTheDocument()
    expect(within(price).getByText("71 $")).toBeInTheDocument()
    // Le calcul appliqué n'est pas écrit : seulement les montants.
    expect(within(price).queryByText(/÷/)).not.toBeInTheDocument()
    expect(within(price).queryByText(/66 \+ 5 = 71/)).not.toBeInTheDocument()
  })

  // Comme `reachSummary`, avec les taxes données (par leur nom dans la liste) au lieu de la seule « Taxe de vente ».
  async function reachSummaryWith(...taxes: (RegExp | string)[]) {
    fetchTaxes.mockResolvedValue(page([SALE_TAX, LAND_TAX, FEE_TAX]) as never)
    await openCreateModal()
    await fillParties()
    for (const tax of taxes) await pickTax(tax)
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))
    await select(T.transactionType.label, /Location LS/)
    await screen.findByText("60 $")
    fireEvent.change(
      screen.getByRole("textbox", { name: /Numéro de la clé/ }),
      { target: { value: "21" } }
    )
    next()
    await waitForSummaryOnly()
    return screen
      .getByRole("heading", { name: T.summary.priceTitle })
      .closest("section")!
  }

  test("une taxe fixe : le récapitulatif l'ajoute telle quelle au sous-total (60 $, + 10 %, 500 $ fixes)", async () => {
    const price = await reachSummaryWith(/Frais de dossier/)

    // 60 + 10 % = 66 $ ; 500 $ ajoutés tels quels, pas 500 % de 66 ; total 566 $.
    expect(within(price).getByText("66 $")).toBeInTheDocument()
    expect(within(price).getByText("Frais de dossier")).toBeInTheDocument()
    expect(
      within(price).getByText(`+ 500 $ · ${T.summary.taxFixed}`)
    ).toBeInTheDocument()
    expect(within(price).getByText("+ 500 $")).toBeInTheDocument()
    expect(within(price).getByText("566 $")).toBeInTheDocument()
    expect(within(price).queryByText(/500 %/)).not.toBeInTheDocument()
  })

  test("un pourcentage et une taxe fixe : le pourcentage se calcule sur le sous-total, pas sur le montant fixe", async () => {
    const price = await reachSummaryWith(/Taxe de vente/, /Frais de dossier/)

    expect(within(price).getByText(/\+ 7 % du sous-total/)).toBeInTheDocument()
    expect(within(price).getByText("+ 5 $")).toBeInTheDocument()
    expect(within(price).getByText("+ 500 $")).toBeInTheDocument()
    // 66 + 5 (7 % de 66) + 500 = 571.
    expect(within(price).getByText("571 $")).toBeInTheDocument()
  })

  test("le montant d'une taxe fixe ne dépend pas du prix : un prix négocié le laisse à 500 $", async () => {
    fetchTaxes.mockResolvedValue(page([SALE_TAX, LAND_TAX, FEE_TAX]) as never)
    await openCreateModal()
    await fillParties()
    await pickTax(/Frais de dossier/)
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))
    await select(T.transactionType.label, /Location LS/)
    await screen.findByText("60 $")

    // Le prix négocié (1 000 $) remplace celui du bien.
    fireEvent.click(screen.getByRole("button", { name: T.basePrice.edit }))
    const negotiated = await screen.findByRole("textbox", {
      name: T.basePrice.inputLabel,
    })
    fireEvent.change(negotiated, { target: { value: "1000" } })
    fireEvent.blur(negotiated)
    fireEvent.change(
      screen.getByRole("textbox", { name: /Numéro de la clé/ }),
      { target: { value: "21" } }
    )
    next()
    await waitForSummaryOnly()

    const price = screen
      .getByRole("heading", { name: T.summary.priceTitle })
      .closest("section")!
    // 1 000 + 10 % = 1 100 ; + 500 $ = 1 600.
    expect(within(price).getByText("+ 500 $")).toBeInTheDocument()
    expect(within(price).getByText("1 600 $")).toBeInTheDocument()
  })

  test("« Enregistrer » avec une taxe fixe n'envoie que son identifiant : ni type, ni montant, ni total", async () => {
    await reachSummaryWith(/Taxe de vente/, /Frais de dossier/)

    fireEvent.click(
      screen.getByRole("button", { name: TRANSACTION.button.submitCreate })
    )

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1))
    expect(create.mock.calls[0][0]).toEqual(
      expect.objectContaining({ taxIds: ["tax-1", "tax-3"] })
    )
    expect(create.mock.calls[0][0]).not.toHaveProperty("total")
    expect(create.mock.calls[0][0]).not.toHaveProperty("taxes")
  })

  test("« Enregistrer » envoie les choix de l'employé, sans total ni marge, puis ferme la fenêtre", async () => {
    await reachSummary()

    fireEvent.click(
      screen.getByRole("button", { name: TRANSACTION.button.submitCreate })
    )

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1))
    expect(create.mock.calls[0][0]).toEqual({
      clientId: "c1",
      propertyId: "p1",
      transactionTypeId: "t-rental",
      basePrice: 60,
      taxIds: ["tax-1"],
      status: "ongoing",
      keyCount: 1,
      keyNumber: "21",
      invoiceNumber: "",
    })
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: TRANSACTION.success.create,
      })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("la liste se recharge après l'enregistrement", async () => {
    await reachSummary()
    const callsBefore = fetchTransactions.mock.calls.length

    fireEvent.click(
      screen.getByRole("button", { name: TRANSACTION.button.submitCreate })
    )

    await waitFor(() =>
      expect(fetchTransactions.mock.calls.length).toBeGreaterThan(callsBefore)
    )
  })

  test("un refus du serveur garde la fenêtre ouverte, sur le récapitulatif, avec le toast d'erreur", async () => {
    create.mockRejectedValueOnce(new Conflict("Ce bien n'est pas disponible."))
    await reachSummary()

    fireEvent.click(
      screen.getByRole("button", { name: TRANSACTION.button.submitCreate })
    )

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: TRANSACTION.error.create,
        description: "Ce bien n'est pas disponible.",
      })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(
      screen.getByText(T.stepOf(3, 3, T.steps.summary))
    ).toBeInTheDocument()
  })

  test("un prix négocié remplace celui du bien : le détail et la requête le reprennent", async () => {
    await openCreateModal()
    await fillParties()
    next()
    await screen.findByText(T.stepOf(2, 3, T.steps.transaction))
    await select(T.transactionType.label, /Location LS/)
    await screen.findByText("60 $")

    fireEvent.click(screen.getByRole("button", { name: T.basePrice.edit }))
    const price = await screen.findByRole("textbox", {
      name: T.basePrice.inputLabel,
    })
    fireEvent.change(price, { target: { value: "50" } })
    fireEvent.blur(price)
    fireEvent.change(
      screen.getByRole("textbox", { name: /Numéro de la clé/ }),
      {
        target: { value: "21" },
      }
    )
    next()
    await screen.findByText(T.stepOf(3, 3, T.steps.summary))

    // La ligne « Prix du bien » n'a pas de texte en dessous (ni « Prix négocié » ni « Loyer · Eli House »).
    const breakdown = within(
      screen
        .getByRole("heading", { name: T.summary.priceTitle })
        .closest("section")!
    )
    expect(breakdown.queryByText(/Prix négocié/)).not.toBeInTheDocument()
    expect(breakdown.queryByText(/Eli House/)).not.toBeInTheDocument()
    // 50 + 10 % = 55 $.
    expect(screen.getAllByText("55 $").length).toBeGreaterThan(0)

    fireEvent.click(
      screen.getByRole("button", { name: TRANSACTION.button.submitCreate })
    )
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ basePrice: 50 })
      )
    )
  })
})

describe("modification", () => {
  async function openEditModal(saved: Partial<Transaction> = {}) {
    fetchTransactions.mockResolvedValue(page([{ ...SAVED, ...saved }]) as never)
    renderPage()
    const rows = await screen.findByRole("table", {
      name: TRANSACTION.table.label,
    })
    await within(rows).findByText("Eli House")
    fireEvent.click(
      within(rows).getByRole("button", {
        name: new RegExp(LIST.table.actions),
      })
    )
    press(
      await screen.findByRole("menuitem", {
        name: TRANSACTION.rowAction.edit,
      })
    )
    await dialog()
    await screen.findByRole("heading", { name: T.editTitle })
    // La liste des biens et celle des types sont chargées.
    await waitFor(() => expect(fetchProperties).toHaveBeenCalled())
    await screen.findByRole("combobox", { name: T.taxes.label })
  }

  // En modification, les trois étapes sont atteintes : la barre d'étapes y mène directement.
  async function goTo(step: "parties" | "transaction" | "summary") {
    const index = ["parties", "transaction", "summary"].indexOf(step)
    fireEvent.click(
      within(
        screen.getByRole("navigation", { name: T.stepsLabel })
      ).getAllByRole("button")[index]
    )
    await screen.findByText(T.stepOf(index + 1, 3, T.steps[step]))
    if (step === "summary") await waitForSummaryOnly()
  }

  const submit = () =>
    screen.getByRole("button", { name: TRANSACTION.button.submitUpdate })

  async function save() {
    await waitFor(() => expect(submit()).toBeEnabled())
    fireEvent.click(submit())
    await waitFor(() => expect(update).toHaveBeenCalled())
    return update.mock.calls[0]
  }

  const typeInvoice = (value: string) =>
    fireEvent.change(
      screen.getByRole("textbox", { name: T.invoiceNumber.label }),
      { target: { value } }
    )

  test("« Modifier » ouvre la fenêtre de l'ajout, préremplie à chaque étape", async () => {
    await openEditModal()

    expect(
      screen.getByText(T.stepOf(1, 3, T.steps.parties))
    ).toBeInTheDocument()
    expect(screen.getByRole("combobox", { name: T.client.label })).toHaveValue(
      "Mitch Crown"
    )
    expect(
      screen.getByRole("combobox", { name: T.property.label })
    ).toHaveValue("Eli House")

    await goTo("transaction")
    expect(
      screen.getByRole("combobox", { name: T.transactionType.label })
    ).toHaveTextContent("Location LS")
    expect(screen.getByText("60 $")).toBeInTheDocument()
    expect(screen.getByText(T.basePrice.source.rental)).toBeInTheDocument()
    expect(
      screen.getByRole("textbox", { name: /Numéro de la clé/ })
    ).toHaveValue("5049")
    expect(
      screen.getByRole("textbox", { name: T.invoiceNumber.label })
    ).toHaveValue("")
  })

  test("« Enregistrer » est grisé tant que rien ne change, puis n'envoie que les champs modifiés", async () => {
    await openEditModal()
    await goTo("summary")
    expect(submit()).toBeDisabled()

    await goTo("transaction")
    typeInvoice("F-2026-0142")
    await goTo("summary")

    expect(await save()).toEqual(["s1", { invoiceNumber: "F-2026-0142" }])
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: TRANSACTION.success.update,
      })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("changer le statut l'envoie seul", async () => {
    await openEditModal()
    await goTo("transaction")
    await select(T.status.label, TRANSACTION.status.terminated)
    await goTo("summary")

    expect(await save()).toEqual(["s1", { status: "terminated" }])
  })

  test("changer de client n'envoie que le client", async () => {
    await openEditModal()
    await pick(T.client.label, /Clarck Allen/)
    await goTo("summary")

    expect(await save()).toEqual(["s1", { clientId: "c2" }])
  })

  test("changer de bien reprend son prix et l'envoie avec lui", async () => {
    fetchProperties.mockResolvedValue([
      {
        type: { id: "type-flat", name: "Appartement" },
        properties: [
          ELI_HOUSE,
          option({ id: "p9", name: "Loft", rentalPrice: 90 }),
        ],
      },
    ] as never)
    await openEditModal()
    await pick(T.property.label, /Loft/)
    await goTo("summary")
    // 90 $ + 10 % = 99 $.
    expect(screen.getAllByText("99 $").length).toBeGreaterThan(0)

    expect(await save()).toEqual(["s1", { propertyId: "p9", basePrice: 90 }])
  })

  test("revenir au bien de la transaction rétablit son prix : plus rien à enregistrer", async () => {
    await openEditModal({ basePrice: 40, total: 44 })
    await pick(T.property.label, /Garage Del Perro/)
    await pick(T.property.label, /Eli House/)
    await goTo("transaction")

    expect(screen.getByText("40 $")).toBeInTheDocument()
    expect(screen.getByText(T.basePrice.source.recorded)).toBeInTheDocument()
    await goTo("summary")
    expect(submit()).toBeDisabled()
  })

  test("la marge, les taxes et le prix enregistrés restent, même si Marges et taxes a changé", async () => {
    // Enregistrée à 0 % (la marge « Location LS » est aujourd'hui à 10 %), avec une taxe qui n'existe plus.
    await openEditModal({
      basePrice: 40,
      margin: { name: "Location LS", value: 0, operator: "increase" },
      taxes: [{ name: "Piscine", type: "fixed", value: 25 }],
      total: 65,
    })
    // La taxe qui n'existe plus reste un jeton, à son taux enregistré.
    expect(screen.getByText(/Piscine \+\s25\s\$/)).toBeInTheDocument()

    await goTo("transaction")
    expect(screen.getByText("40 $")).toBeInTheDocument()
    expect(screen.getByText(T.basePrice.source.recorded)).toBeInTheDocument()

    await goTo("summary")
    expect(screen.getByText("65 $")).toBeInTheDocument()
    expect(screen.getByText(T.summaryReminderEdit)).toBeInTheDocument()
    expect(submit()).toBeDisabled()
  })

  test("une taxe ajoutée s'envoie avec celles qu'on garde", async () => {
    const pool = { name: "Piscine", type: "fixed" as const, value: 25 }
    await openEditModal({ taxes: [pool], total: 91 })
    await pickTax(/Taxe de vente/)
    await goTo("summary")

    expect(await save()).toEqual([
      "s1",
      { keptTaxes: [pool], taxIds: ["tax-1"] },
    ])
  })

  test("retirer une taxe enregistrée envoie la liste sans elle", async () => {
    await openEditModal({
      taxes: [{ name: "Piscine", type: "fixed", value: 25 }],
      total: 91,
    })
    fireEvent.click(
      screen.getByRole("button", { name: T.taxes.remove("Piscine") })
    )
    await goTo("summary")

    expect(await save()).toEqual(["s1", { keptTaxes: [], taxIds: [] }])
  })

  test("un autre type du même sens garde le prix négocié", async () => {
    fetchTypes.mockResolvedValue(
      page([
        RENTAL_TYPE,
        { ...RENTAL_TYPE, id: "t-bc", name: "Location BC", value: 20 },
      ]) as never
    )
    await openEditModal({ basePrice: 80, total: 88 })
    await goTo("transaction")
    await select(T.transactionType.label, /Location BC/)
    expect(screen.getByText("80 $")).toBeInTheDocument()
    await goTo("summary")

    expect(await save()).toEqual([
      "s1",
      { transactionTypeId: "t-bc", basePrice: 80 },
    ])
  })

  test("un bien absent de la liste (hors ligne) reste choisi, sans « Reprendre le prix du bien »", async () => {
    fetchProperties.mockResolvedValue([] as never)
    await openEditModal()
    expect(
      screen.getByRole("combobox", { name: T.property.label })
    ).toHaveValue("Eli House")
    // Sans photo à montrer, sa vignette est l'image de secours.
    expect(
      screen
        .getByRole("dialog")
        .querySelector(`img[src="${PROPERTY_FALLBACK_IMAGE}"]`)
    ).toBeInTheDocument()

    await goTo("transaction")
    fireEvent.click(screen.getByRole("button", { name: T.basePrice.edit }))
    expect(
      screen.queryByRole("button", { name: T.basePrice.reset })
    ).not.toBeInTheDocument()
  })

  test("sans les listes de choix (droits manquants), le statut se modifie quand même", async () => {
    for (const list of [
      fetchClients,
      fetchProperties,
      fetchTypes,
      fetchTaxes,
    ]) {
      list.mockRejectedValue(new Conflict("Accès refusé."))
    }
    renderPage()
    const rows = await screen.findByRole("table", {
      name: TRANSACTION.table.label,
    })
    await within(rows).findByText("Eli House")
    fireEvent.click(
      within(rows).getByRole("button", {
        name: new RegExp(LIST.table.actions),
      })
    )
    press(
      await screen.findByRole("menuitem", {
        name: TRANSACTION.rowAction.edit,
      })
    )
    await dialog()
    await screen.findByText(T.taxes.loadError)

    await goTo("transaction")
    await select(T.status.label, TRANSACTION.status.terminated)
    await goTo("summary")

    expect(await save()).toEqual(["s1", { status: "terminated" }])
  })

  test("un champ vidé à une étape sautée ramène à elle", async () => {
    await openEditModal()
    await goTo("transaction")
    fireEvent.change(
      screen.getByRole("textbox", { name: /Numéro de la clé/ }),
      { target: { value: "" } }
    )
    await goTo("summary")
    fireEvent.click(submit())

    expect(
      await screen.findByText(T.stepOf(2, 3, T.steps.transaction))
    ).toBeInTheDocument()
    expect(
      await screen.findByText("Saisissez le numéro de la clé.")
    ).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
  })

  test("sans le droit de modification, la ligne n'a pas d'action « Modifier »", async () => {
    renderPage({ ...ALL, canUpdate: false })
    const rows = await screen.findByRole("table", {
      name: TRANSACTION.table.label,
    })
    await within(rows).findByText("Eli House")
    fireEvent.click(
      within(rows).getByRole("button", {
        name: new RegExp(LIST.table.actions),
      })
    )

    expect(
      await screen.findByRole("menuitem", {
        name: TRANSACTION.rowAction.delete,
      })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("menuitem", { name: TRANSACTION.rowAction.edit })
    ).not.toBeInTheDocument()
  })
})
