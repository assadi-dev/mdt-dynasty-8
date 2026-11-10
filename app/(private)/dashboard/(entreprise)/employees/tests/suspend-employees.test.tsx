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
import { Conflict } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { formatIsoDateLong } from "@/lib/iso-date"
import { toast } from "@/lib/toaster"

import { useEmployeeRowActions } from "../hooks/use-employee-row-actions"
import { useEmployeesSelectionActions } from "../hooks/use-employees-selection-actions"
import {
  fetchEmployeeGradesApi,
  suspendEmployeeApi,
  suspendEmployeesApi,
} from "../services/employees.api"
import { EMPLOYEES } from "../services/employees.queries"
import type { EmployeeAbilities } from "../types/employee"

vi.mock("../services/employees.api", () => ({
  createEmployeeApi: vi.fn(),
  updateEmployeeApi: vi.fn(),
  changeEmployeeRoleApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn(),
  removeEmployeeApi: vi.fn(),
  removeEmployeesApi: vi.fn(),
  suspendEmployeeApi: vi.fn(),
  suspendEmployeesApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const suspendOne = vi.mocked(suspendEmployeeApi)
const suspendMany = vi.mocked(suspendEmployeesApi)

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

const person = (id: string, firstName: string, lastName: string): Employee => ({
  id,
  firstName,
  lastName,
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "",
  sectors: [],
  zones: [],
  photoId: null,
  photoUrl: null,
  account: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
})

const WESTON = person("e1", "Dominic", "Weston")
const HUNTER = person("e2", "Selina", "Hunter")
const REASON = "Absences répétées"

// Un bouton par déclencheur : la ligne (`suspend`) et la barre de sélection (`suspend` d'une liste).
function Harness({
  selection,
  onSuspended,
}: {
  selection: Employee[]
  onSuspended: () => void
}) {
  const row = useEmployeeRowActions({ abilities: ABILITIES })
  const bar = useEmployeesSelectionActions({
    onDeleted: vi.fn(),
    onSuspended,
    onLifted: vi.fn(),
    onAssigned: vi.fn(),
  })
  return (
    <>
      <button onClick={() => row.suspend(WESTON)}>row</button>
      <button onClick={() => bar.suspend(selection)}>bar</button>
    </>
  )
}

function renderHarness(selection: Employee[] = [WESTON, HUNTER]) {
  const onSuspended = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness selection={selection} onSuspended={onSuspended} />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { onSuspended, invalidate }
}

const TODAY = new Date()
const TOMORROW = new Date(
  TODAY.getFullYear(),
  TODAY.getMonth(),
  TODAY.getDate() + 1
)

const dialog = (name: string | RegExp = EMPLOYEE.suspend.title) =>
  screen.findByRole("dialog", { name })
const startButton = () =>
  screen.getByRole("button", { name: EMPLOYEE.suspend.start })
const endButton = () =>
  screen.getByRole("button", { name: EMPLOYEE.suspend.end })
const indefiniteSwitch = () =>
  screen.getByRole("switch", { name: EMPLOYEE.suspend.indefinite })
const reasonField = () => screen.getByLabelText(EMPLOYEE.suspend.reason)
const submit = () =>
  fireEvent.click(
    screen.getByRole("button", { name: EMPLOYEE.button.submitSuspend })
  )

// Choisit aujourd'hui comme jour de fin : le jour du mois et le nom du mois suffisent à trouver la
// case, quel que soit le jour de la semaine.
async function pickEndToday() {
  fireEvent.click(endButton())
  const grid = await screen.findByRole("grid")
  const month = TODAY.toLocaleDateString("fr-FR", { month: "long" })
  fireEvent.click(
    within(grid).getByRole("button", {
      name: new RegExp(`\\b${TODAY.getDate()} ${month}\\b`),
    })
  )
  await waitFor(() =>
    expect(screen.queryByRole("grid")).not.toBeInTheDocument()
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(fetchEmployeeGradesApi).mockResolvedValue([])
})

describe("Suspendre un employé (action de ligne)", () => {
  test("la fenêtre s'ouvre avec le nom « Prénom Nom », le début au jour même et la fin à choisir", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))

    const form = await dialog()
    expect(form).toHaveTextContent("Dominic Weston")
    expect(startButton()).toHaveTextContent(formatIsoDateLong(TODAY))
    expect(endButton()).toHaveTextContent(EMPLOYEE.suspend.datePlaceholder)
    expect(endButton()).toBeEnabled()
    expect(indefiniteSwitch()).not.toBeChecked()
    expect(form).toHaveTextContent(EMPLOYEE.suspend.note)
    expect(suspendOne).not.toHaveBeenCalled()
    expect(suspendMany).not.toHaveBeenCalled()
  })

  test("sans fin ni durée indéterminée, ni motif : les erreurs s'affichent, rien n'est envoyé", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    submit()

    expect(
      await screen.findByText(
        "Choisissez la date de fin, ou une durée indéterminée."
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText("Saisissez le motif de la suspension.")
    ).toBeInTheDocument()
    expect(suspendOne).not.toHaveBeenCalled()
  })

  test("« Durée indéterminée » grise la fin et masque son astuce, le début reste ; la décocher les rend", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    const form = await dialog()
    expect(form).toHaveTextContent(EMPLOYEE.suspend.endHint)

    fireEvent.click(indefiniteSwitch())
    expect(indefiniteSwitch()).toBeChecked()
    expect(endButton()).toBeDisabled()
    expect(endButton()).toHaveTextContent(EMPLOYEE.suspend.endIndefinite)
    expect(form).not.toHaveTextContent(EMPLOYEE.suspend.endHint)
    expect(startButton()).toBeEnabled()
    expect(startButton()).toHaveTextContent(formatIsoDateLong(TODAY))

    fireEvent.click(indefiniteSwitch())
    expect(indefiniteSwitch()).not.toBeChecked()
    expect(endButton()).toBeEnabled()
    expect(endButton()).toHaveTextContent(EMPLOYEE.suspend.datePlaceholder)
    expect(form).toHaveTextContent(EMPLOYEE.suspend.endHint)
  })

  test("l'interrupteur est au-dessus des champs de date", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    const order = (a: HTMLElement, b: HTMLElement) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
    expect(order(indefiniteSwitch(), startButton())).toBeTruthy()
    expect(order(indefiniteSwitch(), endButton())).toBeTruthy()
  })

  test("la date de fin choisie est gardée (grisée) quand on coche puis décoche la durée indéterminée", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    await pickEndToday()

    fireEvent.click(indefiniteSwitch())
    fireEvent.click(indefiniteSwitch())
    expect(endButton()).toHaveTextContent(formatIsoDateLong(TODAY))
  })

  test("durée indéterminée : la requête part avec `endedAt: null` et sans début (le serveur date l'instant)", async () => {
    suspendOne.mockResolvedValue(WESTON)
    const { invalidate, onSuspended } = renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()

    fireEvent.click(indefiniteSwitch())
    fireEvent.change(reasonField(), { target: { value: `  ${REASON} ` } })
    submit()

    await waitFor(() => expect(suspendOne).toHaveBeenCalledTimes(1))
    const [id, dto] = suspendOne.mock.calls[0]
    expect(id).toBe("e1")
    expect(dto).toEqual({ reason: REASON, endedAt: null })
    expect(dto).not.toHaveProperty("startedAt")
    expect(suspendMany).not.toHaveBeenCalled()

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: EMPLOYEE.success.suspend,
      })
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e1"),
    })
    // Le bouton de ligne ne touche pas à la sélection de la barre.
    expect(onSuspended).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("fin d'aujourd'hui : le jour est compris, la requête porte le premier instant du lendemain", async () => {
    suspendOne.mockResolvedValue(WESTON)
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()

    await pickEndToday()
    expect(endButton()).toHaveTextContent(formatIsoDateLong(TODAY))
    fireEvent.change(reasonField(), { target: { value: REASON } })
    submit()

    await waitFor(() => expect(suspendOne).toHaveBeenCalledTimes(1))
    expect(suspendOne.mock.calls[0][1]).toEqual({
      reason: REASON,
      endedAt: TOMORROW,
    })
  })

  test("un refus (déjà suspendu, rang supérieur…) : toast d'erreur avec le message, la fenêtre et la saisie restent", async () => {
    suspendOne.mockRejectedValue(new Conflict("Cet employé est déjà suspendu."))
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    fireEvent.click(indefiniteSwitch())
    fireEvent.change(reasonField(), { target: { value: REASON } })
    submit()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.suspend,
        description: "Cet employé est déjà suspendu.",
      })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(reasonField()).toHaveValue(REASON)
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("la croix ferme la fenêtre sans rien envoyer", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    fireEvent.click(screen.getByRole("button", { name: /Fermer/ }))
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(suspendOne).not.toHaveBeenCalled()
  })
})

describe("Suspendre plusieurs employés (sélection)", () => {
  test("la fenêtre donne le nombre et les noms de la sélection", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("bar"))

    const form = await dialog("Suspendre 2 employés")
    expect(form).toHaveTextContent("Dominic Weston et Selina Hunter")
    expect(form).toHaveTextContent(EMPLOYEE.suspend.noteMany)
  })

  test("un seul employé sélectionné passe par la route de l'élément", async () => {
    suspendOne.mockResolvedValue(HUNTER)
    renderHarness([HUNTER])
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    fireEvent.click(indefiniteSwitch())
    fireEvent.change(reasonField(), { target: { value: REASON } })
    submit()

    await waitFor(() =>
      expect(suspendOne).toHaveBeenCalledWith("e2", expect.anything())
    )
    expect(suspendMany).not.toHaveBeenCalled()
  })

  test("tout réussi : une seule requête avec les ids et le même motif, succès, sélection vidée", async () => {
    suspendMany.mockResolvedValue({ success: ["e1", "e2"], fail: [] })
    const { invalidate, onSuspended } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog("Suspendre 2 employés")

    fireEvent.click(indefiniteSwitch())
    fireEvent.change(reasonField(), { target: { value: REASON } })
    submit()

    await waitFor(() =>
      expect(suspendMany).toHaveBeenCalledWith(["e1", "e2"], {
        reason: REASON,
        endedAt: null,
      })
    )
    expect(suspendOne).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: EMPLOYEE.success.suspendMany,
      })
    )
    expect(onSuspended).toHaveBeenCalledTimes(1)
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e1"),
    })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e2"),
    })
  })

  test("échec partiel : avertissement avec les raisons, seules les fiches suspendues sont rechargées", async () => {
    suspendMany.mockResolvedValue({
      success: ["e1"],
      fail: [{ id: "e2", reason: "Cet employé est déjà suspendu." }],
    })
    const { invalidate, onSuspended } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog("Suspendre 2 employés")
    fireEvent.click(indefiniteSwitch())
    fireEvent.change(reasonField(), { target: { value: REASON } })
    submit()

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: EMPLOYEE.partial.suspendMany,
        description: "Cet employé est déjà suspendu.",
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e1"),
    })
    expect(invalidate).not.toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e2"),
    })
    expect(onSuspended).toHaveBeenCalled()
  })

  test("rien de suspendu : toast d'erreur, une même raison une seule fois", async () => {
    const reason = "Vous ne gérez que les membres de rang inférieur au vôtre."
    suspendMany.mockResolvedValue({
      success: [],
      fail: [
        { id: "e1", reason },
        { id: "e2", reason },
      ],
    })
    renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog("Suspendre 2 employés")
    fireEvent.click(indefiniteSwitch())
    fireEvent.change(reasonField(), { target: { value: REASON } })
    submit()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.suspendMany,
        description: reason,
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })

  test("une demande refusée (permission) : toast d'erreur, fenêtre ouverte, sélection gardée", async () => {
    suspendMany.mockRejectedValue(new Conflict("Impossible."))
    const { onSuspended } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog("Suspendre 2 employés")
    fireEvent.click(indefiniteSwitch())
    fireEvent.change(reasonField(), { target: { value: REASON } })
    submit()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.suspendMany,
        description: "Impossible.",
      })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(onSuspended).not.toHaveBeenCalled()
  })
})
