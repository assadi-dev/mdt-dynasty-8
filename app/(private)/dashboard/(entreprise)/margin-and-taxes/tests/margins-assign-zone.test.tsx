import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { MARGIN } from "@/constants/margin"
import { Forbidden, NotFound } from "@/core/http/http-errors"
import type { TransactionType } from "@/features/transaction-types/dto/schema"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"
import { toast } from "@/lib/toaster"

import { useMarginRowActions } from "../hooks/use-margin-row-actions"
import { useMarginsSelectionActions } from "../hooks/use-margins-selection-actions"
import { setMarginsZoneApi, updateMarginApi } from "../services/margins.api"
import { MARGINS } from "../services/margins.queries"
import { fetchZoneCollectionApi } from "../services/zones.api"
import { ZONES } from "../services/zones.queries"

vi.mock("../services/margins.api", () => ({
  fetchMarginCollectionApi: vi.fn(),
  createMarginApi: vi.fn(),
  updateMarginApi: vi.fn(),
  removeMarginApi: vi.fn(),
  removeMarginsApi: vi.fn(),
  setMarginsZoneApi: vi.fn(),
}))
vi.mock("../services/zones.api", () => ({
  fetchZoneCollectionApi: vi.fn(),
  createZoneApi: vi.fn(),
  updateZoneApi: vi.fn(),
  removeZoneApi: vi.fn(),
  removeZonesApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const updateMargin = vi.mocked(updateMarginApi)
const setMarginsZone = vi.mocked(setMarginsZoneApi)
const fetchZones = vi.mocked(fetchZoneCollectionApi)

const zone = (id: string, name: string): ZoneWithUsage => ({
  id,
  name,
  description: null,
  transactionTypeCount: 0,
  createdAt: new Date("2026-11-01T10:00:00Z"),
  updatedAt: new Date("2026-11-01T10:00:00Z"),
})
const NORD = zone("zone-nord", "Nord")
const SUD = zone("zone-sud", "Sud")
const EST = zone("zone-est", "Est")

const margin = (overrides: Partial<TransactionType>): TransactionType => ({
  id: "m1",
  name: "Location LS",
  value: 10,
  operator: "increase",
  commercialMode: "rental",
  zone: { id: NORD.id, name: NORD.name },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
  ...overrides,
})
const LOCATION_LS = margin({})
const VENTES_LS = margin({
  id: "m2",
  name: "Ventes LS",
  commercialMode: "sale",
  zone: null,
})

const page = (items: ZoneWithUsage[]) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 100,
  pageCount: 1,
})

// Un bouton par déclencheur : l'action de ligne (`assignZone`, une marge) et la barre de sélection
// (`assignZone` d'une liste). Les fenêtres s'ouvrent comme dans la page, par le ModalProvider.
function Harness({
  row,
  selection,
  onDone,
}: {
  row: TransactionType
  selection: TransactionType[]
  onDone: () => void
}) {
  const rowActions = useMarginRowActions()
  const bar = useMarginsSelectionActions({ onDone })
  return (
    <>
      <button onClick={() => rowActions.assignZone(row)}>row</button>
      <button onClick={() => bar.assignZone(selection)}>bar</button>
    </>
  )
}

function renderHarness({
  row = LOCATION_LS,
  selection = [LOCATION_LS, VENTES_LS],
}: { row?: TransactionType; selection?: TransactionType[] } = {}) {
  const onDone = vi.fn()
  const queryClient = new QueryClient({
    // Le chargement des secteurs pose ses propres réessais (`skipRetryWhenForbidden`) : sans délai, l'échec
    // se rend tout de suite.
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness row={row} selection={selection} onDone={onDone} />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { onDone, invalidate }
}

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

const dialog = () => screen.findByRole("dialog")
const findZoneMenu = () =>
  screen.findByRole("combobox", {
    name: new RegExp(`^${MARGIN.assignZone.label}`),
  })
// Le menu des secteurs une fois leur liste chargée : tant qu'elle charge, il est inactif.
async function zoneMenu() {
  const menu = await findZoneMenu()
  await waitFor(() => expect(menu).toBeEnabled())
  return menu
}
const option = (name: string | RegExp) => screen.findByRole("option", { name })
// Ouvre le menu des secteurs et choisit une option par son nom.
async function choose(name: string | RegExp) {
  press(await zoneMenu())
  press(await option(name))
}
const confirmButton = (name: string) => screen.getByRole("button", { name })
// Le bouton de confirmation, une fois activé (un choix est fait).
const enabledConfirm = (name: string) =>
  waitFor(() => {
    const button = confirmButton(name)
    expect(button).toBeEnabled()
    return button
  })

beforeEach(() => {
  vi.resetAllMocks()
  fetchZones.mockResolvedValue(page([EST, NORD, SUD]))
})

describe("Affecter à un secteur (action de ligne)", () => {
  test("la fenêtre nomme la marge et propose un menu : rien n'est choisi ni envoyé d'avance", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))

    const modal = await dialog()
    expect(modal).toHaveTextContent(MARGIN.assignZone.title)
    expect(modal).toHaveTextContent(MARGIN.assignZone.description)
    expect(within(modal).getByText("Location LS")).toBeInTheDocument()
    expect(await zoneMenu()).toHaveTextContent(MARGIN.assignZone.placeholder)
    expect(updateMargin).not.toHaveBeenCalled()
    expect(setMarginsZone).not.toHaveBeenCalled()
  })

  test("le menu liste les secteurs dans l'ordre, puis « Aucun secteur » en dernier", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    press(await zoneMenu())
    await option("Est")
    expect(
      screen.getAllByRole("option").map((item) => item.textContent)
    ).toEqual([
      "Est",
      `Nord${MARGIN.assignZone.current}`,
      "Sud",
      "Aucun secteur",
    ])
  })

  test("le secteur actuel est marqué « Actuel » et ne se choisit pas", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    press(await zoneMenu())
    expect(await option(/^Nord/)).toHaveAttribute("aria-disabled", "true")
    expect(await option("Sud")).not.toHaveAttribute("aria-disabled", "true")
    expect(
      await option(new RegExp(`^${MARGIN.assignZone.none}`))
    ).not.toHaveAttribute("aria-disabled", "true")
  })

  test("une marge sans secteur : « Aucun secteur » est son choix actuel", async () => {
    renderHarness({ row: VENTES_LS })
    fireEvent.click(screen.getByText("row"))
    press(await zoneMenu())
    expect(
      await option(new RegExp(`^${MARGIN.assignZone.none}`))
    ).toHaveAttribute("aria-disabled", "true")
    expect(await option("Nord")).not.toHaveAttribute("aria-disabled", "true")
  })

  test("confirmer exige un choix ; le menu montre ensuite le secteur choisi", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await zoneMenu()
    expect(confirmButton(MARGIN.button.confirmAssignZone)).toBeDisabled()

    await choose("Sud")
    await enabledConfirm(MARGIN.button.confirmAssignZone)
    expect(await zoneMenu()).toHaveTextContent("Sud")
  })

  test("confirmer envoie le secteur par la route de la marge, invalide les marges ET les secteurs et notifie", async () => {
    updateMargin.mockResolvedValue(
      margin({ zone: { id: SUD.id, name: "Sud" } })
    )
    const { invalidate, onDone } = renderHarness()
    fireEvent.click(screen.getByText("row"))
    await choose("Sud")
    fireEvent.click(await enabledConfirm(MARGIN.button.confirmAssignZone))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: MARGIN.success.assignZone,
      })
    )
    expect(updateMargin).toHaveBeenCalledWith("m1", { zoneId: "zone-sud" })
    expect(setMarginsZone).not.toHaveBeenCalled()
    // Le secteur d'une marge change le nombre de marges de chaque secteur (onglet « Secteurs »).
    expect(invalidate).toHaveBeenCalledWith({ queryKey: MARGINS.collection })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ZONES.collection })
    // L'action de ligne n'a pas de sélection à vider.
    expect(onDone).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("« Aucun secteur » détache la marge : `zoneId: null`, bouton et toast de retrait", async () => {
    updateMargin.mockResolvedValue(margin({ zone: null }))
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await choose(new RegExp(`^${MARGIN.assignZone.none}`))
    expect(screen.getByText(MARGIN.assignZone.noneHint)).toBeInTheDocument()

    fireEvent.click(await enabledConfirm(MARGIN.button.confirmRemoveZone))
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: MARGIN.success.removeZone,
      })
    )
    expect(updateMargin).toHaveBeenCalledWith("m1", { zoneId: null })
  })

  test("un échec : toast d'erreur avec le message de l'API, la fenêtre reste ouverte avec le choix fait", async () => {
    updateMargin.mockRejectedValue(new NotFound("Zone introuvable."))
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await choose("Sud")
    fireEvent.click(await enabledConfirm(MARGIN.button.confirmAssignZone))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: MARGIN.error.assignZone,
        description: "Zone introuvable.",
      })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(await zoneMenu()).toHaveTextContent("Sud")
    expect(toast.success).not.toHaveBeenCalled()
  })
})

describe("Affecter à un secteur (barre de sélection)", () => {
  test("le nombre dans le titre, les noms des marges, aucun secteur « Actuel »", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("bar"))

    const modal = await dialog()
    expect(modal).toHaveTextContent(MARGIN.assignZone.manyTitle(2))
    expect(modal).toHaveTextContent(MARGIN.assignZone.manyDescription)
    expect(within(modal).getByText("Location LS")).toBeInTheDocument()
    expect(within(modal).getByText("Ventes LS")).toBeInTheDocument()
    press(await zoneMenu())
    await option("Nord")
    for (const item of screen.getAllByRole("option")) {
      expect(item).not.toHaveTextContent(MARGIN.assignZone.current)
      expect(item).not.toHaveAttribute("aria-disabled", "true")
    }
  })

  test("confirmer envoie les ids par la route de la collection, vide la sélection et notifie", async () => {
    setMarginsZone.mockResolvedValue({ success: ["m1", "m2"], fail: [] })
    const { onDone, invalidate } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await choose("Sud")
    fireEvent.click(await enabledConfirm(MARGIN.button.confirmAssignZone))

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1))
    expect(setMarginsZone).toHaveBeenCalledWith(["m1", "m2"], "zone-sud")
    expect(updateMargin).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: MARGIN.success.assignZoneMany,
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: MARGINS.collection })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ZONES.collection })
  })

  test("« Aucun secteur » détache toutes les marges : `null` par la route de la collection", async () => {
    setMarginsZone.mockResolvedValue({ success: ["m1", "m2"], fail: [] })
    renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await choose(new RegExp(`^${MARGIN.assignZone.none}`))
    fireEvent.click(await enabledConfirm(MARGIN.button.confirmRemoveZone))

    await waitFor(() =>
      expect(setMarginsZone).toHaveBeenCalledWith(["m1", "m2"], null)
    )
    expect(toast.success).toHaveBeenCalledWith({
      title: MARGIN.success.removeZoneMany,
    })
  })

  test("un échec partiel : avertissement avec les raisons, la liste se recharge, la sélection se vide", async () => {
    setMarginsZone.mockResolvedValue({
      success: ["m1"],
      fail: [{ id: "m2", reason: "Type de transaction introuvable." }],
    })
    const { onDone, invalidate } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await choose("Sud")
    fireEvent.click(await enabledConfirm(MARGIN.button.confirmAssignZone))

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: MARGIN.partial.assignZoneMany,
        description: "Type de transaction introuvable.",
      })
    )
    expect(onDone).toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: MARGINS.collection })
  })

  test("rien d'affecté : toast d'erreur avec les raisons, sans doublon", async () => {
    setMarginsZone.mockResolvedValue({
      success: [],
      fail: [
        { id: "m1", reason: "Type de transaction introuvable." },
        { id: "m2", reason: "Type de transaction introuvable." },
      ],
    })
    renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await choose("Sud")
    fireEvent.click(await enabledConfirm(MARGIN.button.confirmAssignZone))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: MARGIN.error.assignZoneMany,
        description: "Type de transaction introuvable.",
      })
    )
  })

  test("une demande refusée : toast d'erreur, la fenêtre reste ouverte et la sélection aussi", async () => {
    setMarginsZone.mockRejectedValue(new Forbidden("Accès refusé."))
    const { onDone } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await choose("Sud")
    fireEvent.click(await enabledConfirm(MARGIN.button.confirmAssignZone))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: MARGIN.error.assignZoneMany,
        description: "Accès refusé.",
      })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(onDone).not.toHaveBeenCalled()
  })
})

describe("la liste des secteurs", () => {
  test("pendant le chargement : le menu est inactif et le dit, rien à confirmer", async () => {
    fetchZones.mockReturnValue(new Promise(() => {}))
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    const menu = await findZoneMenu()
    expect(menu).toHaveTextContent(MARGIN.assignZone.loading)
    expect(menu).toBeDisabled()
    expect(confirmButton(MARGIN.button.confirmAssignZone)).toBeDisabled()
  })

  test("chargement en échec : un message d'erreur à la place du menu, rien à confirmer", async () => {
    fetchZones.mockRejectedValue(new Error("boom"))
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    expect(await screen.findByRole("alert")).toHaveTextContent(
      MARGIN.assignZone.loadError
    )
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument()
    expect(confirmButton(MARGIN.button.confirmAssignZone)).toBeDisabled()
  })

  test("aucun secteur : le message l'explique, « Aucun secteur » reste proposé", async () => {
    fetchZones.mockResolvedValue(page([]))
    renderHarness({ row: LOCATION_LS })
    fireEvent.click(screen.getByText("row"))
    expect(await screen.findByText(MARGIN.assignZone.empty)).toBeInTheDocument()
    press(await zoneMenu())
    await option(new RegExp(`^${MARGIN.assignZone.none}`))
    expect(screen.getAllByRole("option")).toHaveLength(1)
  })
})
