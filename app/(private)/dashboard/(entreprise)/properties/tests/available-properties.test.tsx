import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { LIST } from "@/constants/list"
import { PROPERTY } from "@/constants/property"

import { PropertiesPageClient } from "../components/properties-page-client"
import { PropertiesMock } from "../mocks/properties.mock"
import type { PropertyAbilities } from "../types/property"

const router = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

// Ce que `getAvailablePropertyAbilities` rend : jamais d'ajout, de modification ni de suppression ; seule la
// disponibilité dépend des droits.
const WITH_AVAILABILITY: PropertyAbilities = {
  canCreate: false,
  canUpdate: false,
  canDelete: false,
  canUpdateAvailability: true,
}
const READ_ONLY: PropertyAbilities = {
  ...WITH_AVAILABILITY,
  canUpdateAvailability: false,
}
// Un rôle qui pourrait tout sur la page Biens : la page « Biens disponibles » ne le montre pas pour autant.
const EVERYTHING: PropertyAbilities = {
  canCreate: true,
  canUpdate: true,
  canDelete: true,
  canUpdateAvailability: true,
}

// Dans le mock : Villa Vespucci Beach, Loft Vinewood Hills et Bureau Downtown sont disponibles ; Garage
// Strawberry et Maison Grapeseed ne le sont pas (Maison Grapeseed est aussi hors ligne). La page les liste tous.
const AVAILABLE = [
  "Villa Vespucci Beach",
  "Loft Vinewood Hills",
  "Bureau Downtown",
]
const UNAVAILABLE = ["Garage Strawberry", "Maison Grapeseed"]
const ALL_PROPERTIES = [...AVAILABLE, ...UNAVAILABLE]

// Le Select, le menu et la case de Base UI réagissent aux événements de pointeur complets.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderPage({
  abilities = WITH_AVAILABILITY,
  searchParams = "",
}: { abilities?: PropertyAbilities; searchParams?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter hasMemory searchParams={searchParams}>
        <ModalProvider>
          <PropertiesPageClient abilities={abilities} scope="available" />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
}

const table = () =>
  screen.findByRole("table", { name: PROPERTY.available.tableLabel })
const headers = async () =>
  within(await table())
    .getAllByRole("columnheader")
    .map((header) => header.textContent?.trim())
    .filter(Boolean)
const names = async () => {
  const body = within(await table())
  // Les lignes arrivent après le squelette : on attend qu'il y en ait.
  await waitFor(() =>
    expect(body.queryAllByTestId("data-table-skeleton-row")).toHaveLength(0)
  )
  await waitFor(() =>
    expect(body.getAllByRole("row").length).toBeGreaterThan(1)
  )
  return body
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.querySelector("td span.font-semibold")?.textContent)
    .filter(Boolean)
}

beforeEach(() => {
  PropertiesMock.reset()
  vi.clearAllMocks()
})

afterEach(() => {
  // L'espion de `PropertiesMock.list` se rend même quand un test échoue avant sa propre restauration.
  vi.restoreAllMocks()
})

describe("Biens disponibles : le tableau", () => {
  test("liste tous les biens, disponibles ou non, en ligne ou non", async () => {
    renderPage()
    expect((await names()).sort()).toEqual([...ALL_PROPERTIES].sort())
  })

  test("le filtre « Disponibilité » de l'URL est honoré", async () => {
    renderPage({ searchParams: "?isAvailable=false" })
    expect((await names()).sort()).toEqual([...UNAVAILABLE].sort())
  })

  test("`?isOnline=` n'a aucun effet : cette page ne filtre pas sur la mise en ligne", async () => {
    renderPage({ searchParams: "?isOnline=false" })
    expect((await names()).sort()).toEqual([...ALL_PROPERTIES].sort())
  })

  test("sans la colonne « En ligne » ni colonne d'actions, avec « Disponible » pour qui peut la changer", async () => {
    renderPage({ abilities: EVERYTHING })
    const columns = await headers()
    expect(columns).toContain(PROPERTY.column.property)
    expect(columns).toContain(PROPERTY.column.available)
    expect(columns).not.toContain(PROPERTY.column.online)
    expect(screen.queryByRole("button", { name: /Actions pour/ })).toBeNull()
  })

  test("la colonne « Disponible » n'existe que pour qui peut changer la disponibilité", async () => {
    renderPage({ abilities: READ_ONLY })
    const columns = await headers()
    expect(columns).not.toContain(PROPERTY.column.available)
    expect(columns).not.toContain(PROPERTY.column.online)
    expect(columns).toContain(PROPERTY.column.rentalPrice)
  })

  test("pas d'« Ajouter », pas de cases à cocher, même avec tous les droits des Biens", async () => {
    renderPage({ abilities: EVERYTHING })
    await names()
    expect(
      screen.queryByRole("link", { name: PROPERTY.button.create })
    ).toBeNull()
    expect(
      screen.queryByRole("checkbox", { name: LIST.table.selectPage })
    ).toBeNull()
  })

  test("le panneau « Filtres » a « Disponibilité » mais pas « En ligne »", async () => {
    renderPage()
    await names()
    press(
      screen.getByRole("button", { name: new RegExp(PROPERTY.filter.button) })
    )
    const panel = await screen.findByText(PROPERTY.filter.apply)
    expect(panel).toBeInTheDocument()
    expect(
      screen.getByLabelText(PROPERTY.filter.type.label)
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText(PROPERTY.filter.commercialMode.label)
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText(PROPERTY.filter.availability.label)
    ).toBeInTheDocument()
    expect(screen.queryByLabelText(PROPERTY.filter.online.label)).toBeNull()
  })

  test("une liste vide le dit", async () => {
    vi.spyOn(PropertiesMock, "list").mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 10,
      pageCount: 0,
    })
    renderPage()
    expect(
      await screen.findByText(PROPERTY.available.emptyTitle)
    ).toBeInTheDocument()
  })

  test("l'interrupteur « Disponible » change l'état du bien, qui reste dans la liste", async () => {
    renderPage()
    await names()
    const rowOf = async () =>
      within(await table())
        .getAllByRole("row")
        .find((candidate) => within(candidate).queryByText("Bureau Downtown"))!
    const toggle = async () => within(await rowOf()).getByRole("switch")
    expect(await toggle()).toBeChecked()

    press(await toggle())

    await waitFor(async () => expect(await toggle()).not.toBeChecked())
    expect(await names()).toContain("Bureau Downtown")
  })
})

describe("Biens disponibles : les cartes", () => {
  const cards = async () =>
    within(
      await screen.findByRole("list", {
        name: PROPERTY.available.cardListLabel,
      })
    ).getAllByRole("listitem")

  test("tous les biens, sans pastille d'état ni menu « ⋮ »", async () => {
    renderPage({ abilities: EVERYTHING, searchParams: "?vue=cartes" })
    await screen.findByText(AVAILABLE[0])
    const items = await cards()
    expect(items).toHaveLength(ALL_PROPERTIES.length)
    for (const status of Object.values(PROPERTY.card.status)) {
      expect(screen.queryByText(status)).toBeNull()
    }
    expect(screen.queryByRole("button", { name: /Actions pour/ })).toBeNull()
  })

  test("« Disponible » en pied de carte pour qui le peut, jamais « En ligne »", async () => {
    renderPage({ searchParams: "?vue=cartes" })
    await screen.findByText(AVAILABLE[0])
    const [first] = await cards()
    expect(
      within(first).getByText(PROPERTY.toggle.available.label)
    ).toBeInTheDocument()
    expect(within(first).queryByText(PROPERTY.toggle.online.label)).toBeNull()
  })

  test("sans le droit, les cartes n'ont pas de pied", async () => {
    renderPage({ abilities: READ_ONLY, searchParams: "?vue=cartes" })
    await screen.findByText(AVAILABLE[0])
    const [first] = await cards()
    expect(within(first).queryByRole("switch")).toBeNull()
    expect(
      within(first).queryByText(PROPERTY.toggle.available.label)
    ).toBeNull()
  })
})
