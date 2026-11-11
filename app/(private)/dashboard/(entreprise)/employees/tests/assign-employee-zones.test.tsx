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
import { EMPLOYEE } from "@/constants/employee"
import { BadRequest, Forbidden } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"
import { toast } from "@/lib/toaster"

import { useEmployeeRowActions } from "../hooks/use-employee-row-actions"
import { useEmployeesSelectionActions } from "../hooks/use-employees-selection-actions"
import {
  setEmployeesZonesApi,
  updateEmployeeApi,
} from "../services/employees.api"
import { EMPLOYEES } from "../services/employees.queries"
import { fetchZoneCollectionApi } from "../services/zones.api"
import type { EmployeeAbilities } from "../types/employee"

vi.mock("../services/employees.api", () => ({
  createEmployeeApi: vi.fn(),
  updateEmployeeApi: vi.fn(),
  changeEmployeeRoleApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn(),
  removeEmployeeApi: vi.fn(),
  removeEmployeesApi: vi.fn(),
  setEmployeesZonesApi: vi.fn(),
}))
vi.mock("../services/zones.api", () => ({
  fetchZoneCollectionApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const updateEmployee = vi.mocked(updateEmployeeApi)
const setZones = vi.mocked(setEmployeesZonesApi)
const fetchZones = vi.mocked(fetchZoneCollectionApi)

const ABILITIES: EmployeeAbilities = {
  canCreate: true,
  canUpdate: true,
  canChangeRole: true,
  canSuspend: true,
  canLift: true,
  canDelete: true,
  canAssignZone: true,
  canChangePhoto: false,
}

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

const page = (items: ZoneWithUsage[]) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 100,
  pageCount: 1,
})

const person = (
  id: string,
  firstName: string,
  lastName: string,
  zones: { id: string; name: string }[] = []
): Employee => ({
  id,
  firstName,
  lastName,
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "",
  sectors: [],
  zones,
  photoId: null,
  photoUrl: null,
  account: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
})

// Dominic a deux secteurs, Selina aucun.
const WESTON = person("e1", "Dominic", "Weston", [
  { id: NORD.id, name: "Nord" },
  { id: SUD.id, name: "Sud" },
])
const HUNTER = person("e2", "Selina", "Hunter")

// Un bouton par déclencheur : l'action de ligne (`assignZone`, un employé) et la barre de sélection (`assignZone` d'une
// liste). Les fenêtres s'ouvrent comme dans la page, par le ModalProvider.
function Harness({
  row,
  selection,
  onAssigned,
}: {
  row: Employee
  selection: Employee[]
  onAssigned: () => void
}) {
  const rowActions = useEmployeeRowActions({ abilities: ABILITIES })
  const bar = useEmployeesSelectionActions({
    onDeleted: vi.fn(),
    onSuspended: vi.fn(),
    onLifted: vi.fn(),
    onAssigned,
  })
  return (
    <>
      <button onClick={() => rowActions.assignZone(row)}>row</button>
      <button onClick={() => bar.assignZone(selection)}>bar</button>
    </>
  )
}

function renderHarness({
  row = WESTON,
  selection = [WESTON, HUNTER],
}: { row?: Employee; selection?: Employee[] } = {}) {
  const onAssigned = vi.fn()
  const queryClient = new QueryClient({
    // Le chargement des secteurs pose ses propres réessais : sans délai, l'échec se rend tout de suite.
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness row={row} selection={selection} onAssigned={onAssigned} />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { onAssigned, invalidate }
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
const findMenu = () =>
  screen.findByRole("combobox", {
    name: new RegExp(`^${EMPLOYEE.assignZone.label}`),
  })
// Le menu des secteurs une fois leur liste chargée : tant qu'elle charge, il est inactif.
async function zoneMenu() {
  const menu = await findMenu()
  await waitFor(() => expect(menu).toBeEnabled())
  return menu
}
async function openMenu() {
  press(await zoneMenu())
  await screen.findByRole("listbox")
}
const pick = (name: string) => press(screen.getByRole("option", { name }))
const confirmButton = (name: string) => screen.getByRole("button", { name })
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
  test("la fenêtre nomme l'employé et son menu part de ses secteurs actuels ; rien n'est envoyé d'avance", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))

    const modal = await dialog()
    expect(modal).toHaveTextContent(EMPLOYEE.assignZone.title)
    expect(modal).toHaveTextContent(EMPLOYEE.assignZone.description)
    expect(within(modal).getByText("Dominic Weston")).toBeInTheDocument()
    expect(await zoneMenu()).toHaveTextContent("Nord +1")
    expect(updateEmployee).not.toHaveBeenCalled()
    expect(setZones).not.toHaveBeenCalled()
  })

  test("le menu liste les secteurs par ordre du nom, sans « Aucun » : tout décocher les retire", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await openMenu()
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["Est", "Nord", "Sud"])
  })

  test("confirmer exige un changement : sans toucher au menu, ou en recochant les mêmes secteurs, le bouton reste inactif", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await zoneMenu()
    expect(confirmButton(EMPLOYEE.button.confirmAssignZone)).toBeDisabled()

    await openMenu()
    // Décocher puis recocher : les mêmes secteurs, dans un autre ordre.
    pick("Nord")
    pick("Nord")
    expect(confirmButton(EMPLOYEE.button.confirmAssignZone)).toBeDisabled()

    pick("Est")
    await enabledConfirm(EMPLOYEE.button.confirmAssignZone)
  })

  test("confirmer envoie les secteurs choisis par la route de la modification, invalide la liste et la fiche et notifie", async () => {
    updateEmployee.mockResolvedValue(WESTON)
    const { invalidate, onAssigned } = renderHarness()
    fireEvent.click(screen.getByText("row"))
    await openMenu()
    pick("Est")
    fireEvent.click(await enabledConfirm(EMPLOYEE.button.confirmAssignZone))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: EMPLOYEE.success.assignZone,
      })
    )
    // Les secteurs choisis **remplacent** l'affectation : Nord, Sud et Est.
    expect(updateEmployee).toHaveBeenCalledWith("e1", {
      zoneIds: ["zone-nord", "zone-sud", "zone-est"],
    })
    expect(setZones).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e1"),
    })
    // L'action de ligne n'a pas de sélection à vider.
    expect(onAssigned).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("tout décocher retire l'affectation : `zoneIds: []`, bouton, phrase et toast de retrait", async () => {
    updateEmployee.mockResolvedValue(HUNTER)
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await openMenu()
    pick("Nord")
    pick("Sud")
    expect(screen.getByText(EMPLOYEE.assignZone.noneHint)).toBeInTheDocument()

    fireEvent.click(await enabledConfirm(EMPLOYEE.button.confirmRemoveZone))
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: EMPLOYEE.success.removeZone,
      })
    )
    expect(updateEmployee).toHaveBeenCalledWith("e1", { zoneIds: [] })
  })

  test("un employé sans affectation : le menu part vide (invite), « Affecter » après un choix", async () => {
    updateEmployee.mockResolvedValue(HUNTER)
    renderHarness({ row: HUNTER })
    fireEvent.click(screen.getByText("row"))
    expect(await zoneMenu()).toHaveTextContent(EMPLOYEE.assignZone.placeholder)
    await openMenu()
    pick("Sud")
    fireEvent.click(await enabledConfirm(EMPLOYEE.button.confirmAssignZone))
    await waitFor(() =>
      expect(updateEmployee).toHaveBeenCalledWith("e2", {
        zoneIds: ["zone-sud"],
      })
    )
  })

  test("un échec : toast d'erreur avec le message de l'API, la fenêtre reste ouverte avec le choix fait", async () => {
    updateEmployee.mockRejectedValue(new BadRequest("Zone introuvable."))
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await openMenu()
    pick("Est")
    fireEvent.click(await enabledConfirm(EMPLOYEE.button.confirmAssignZone))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.assignZone,
        description: "Zone introuvable.",
      })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(await zoneMenu()).toHaveTextContent("Nord +2")
    expect(toast.success).not.toHaveBeenCalled()
  })
})

describe("Affecter à un secteur (barre de sélection)", () => {
  test("le nombre dans le titre, les noms, le menu part vide et dit qu'il remplace l'affectation de chacun", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("bar"))

    const modal = await dialog()
    expect(modal).toHaveTextContent(EMPLOYEE.assignZone.manyTitle(2))
    expect(modal).toHaveTextContent(EMPLOYEE.assignZone.manyDescription)
    expect(within(modal).getByText("Dominic Weston")).toBeInTheDocument()
    expect(within(modal).getByText("Selina Hunter")).toBeInTheDocument()
    // Même si Dominic a déjà des secteurs : pour plusieurs employés, le menu part vide.
    expect(await zoneMenu()).toHaveTextContent(EMPLOYEE.assignZone.placeholder)
    expect(confirmButton(EMPLOYEE.button.confirmAssignZone)).toBeDisabled()
  })

  test("confirmer envoie les ids et les secteurs par la route de la collection, vide la sélection et notifie", async () => {
    setZones.mockResolvedValue({ success: ["e1", "e2"], fail: [] })
    const { onAssigned, invalidate } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await openMenu()
    pick("Nord")
    pick("Sud")
    fireEvent.click(await enabledConfirm(EMPLOYEE.button.confirmAssignZone))

    await waitFor(() => expect(onAssigned).toHaveBeenCalledTimes(1))
    expect(setZones).toHaveBeenCalledWith(
      ["e1", "e2"],
      ["zone-nord", "zone-sud"]
    )
    expect(updateEmployee).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: EMPLOYEE.success.assignZoneMany,
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
  })

  test("toucher le menu puis tout décocher retire l'affectation de chacun : `zoneIds: []`", async () => {
    setZones.mockResolvedValue({ success: ["e1", "e2"], fail: [] })
    renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await openMenu()
    pick("Est")
    pick("Est")
    fireEvent.click(await enabledConfirm(EMPLOYEE.button.confirmRemoveZone))

    await waitFor(() => expect(setZones).toHaveBeenCalledWith(["e1", "e2"], []))
    expect(toast.success).toHaveBeenCalledWith({
      title: EMPLOYEE.success.removeZoneMany,
    })
  })

  test("un échec partiel : avertissement avec les raisons, la liste se recharge, la sélection se vide", async () => {
    setZones.mockResolvedValue({
      success: ["e1"],
      fail: [{ id: "e2", reason: "Vous ne pouvez pas gérer ce membre." }],
    })
    const { onAssigned, invalidate } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await openMenu()
    pick("Est")
    fireEvent.click(await enabledConfirm(EMPLOYEE.button.confirmAssignZone))

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: EMPLOYEE.partial.assignZoneMany,
        description: "Vous ne pouvez pas gérer ce membre.",
      })
    )
    expect(onAssigned).toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
  })

  test("rien d'affecté : toast d'erreur avec les raisons, sans doublon", async () => {
    setZones.mockResolvedValue({
      success: [],
      fail: [
        { id: "e1", reason: "Employé introuvable." },
        { id: "e2", reason: "Employé introuvable." },
      ],
    })
    renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await openMenu()
    pick("Est")
    fireEvent.click(await enabledConfirm(EMPLOYEE.button.confirmAssignZone))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.assignZoneMany,
        description: "Employé introuvable.",
      })
    )
  })

  test("une demande refusée : toast d'erreur, la fenêtre reste ouverte et la sélection aussi", async () => {
    setZones.mockRejectedValue(new Forbidden("Accès refusé."))
    const { onAssigned } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await openMenu()
    pick("Est")
    fireEvent.click(await enabledConfirm(EMPLOYEE.button.confirmAssignZone))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.assignZoneMany,
        description: "Accès refusé.",
      })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(onAssigned).not.toHaveBeenCalled()
  })
})

describe("la liste des secteurs", () => {
  test("pendant le chargement : le menu est inactif et le dit, rien à confirmer", async () => {
    fetchZones.mockReturnValue(new Promise(() => {}))
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    const menu = await findMenu()
    expect(menu).toHaveTextContent(EMPLOYEE.assignZone.loading)
    expect(menu).toBeDisabled()
    expect(confirmButton(EMPLOYEE.button.confirmAssignZone)).toBeDisabled()
  })

  test("chargement en échec : un message d'erreur à la place du menu, rien à confirmer", async () => {
    fetchZones.mockRejectedValue(new Error("boom"))
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    expect(await screen.findByRole("alert")).toHaveTextContent(
      EMPLOYEE.assignZone.loadError
    )
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument()
    expect(confirmButton(EMPLOYEE.button.confirmAssignZone)).toBeDisabled()
  })

  test("aucun secteur défini : le message l'explique", async () => {
    fetchZones.mockResolvedValue(page([]))
    renderHarness({ row: HUNTER })
    fireEvent.click(screen.getByText("row"))
    expect(
      await screen.findByText(EMPLOYEE.assignZone.empty)
    ).toBeInTheDocument()
  })
})
