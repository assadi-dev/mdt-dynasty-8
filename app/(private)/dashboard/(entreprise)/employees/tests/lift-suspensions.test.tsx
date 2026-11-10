import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { EMPLOYEE } from "@/constants/employee"
import { Conflict } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { useEmployeeRowActions } from "../hooks/use-employee-row-actions"
import { useEmployeesSelectionActions } from "../hooks/use-employees-selection-actions"
import {
  fetchEmployeeGradesApi,
  liftEmployeeApi,
  liftEmployeesApi,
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
  liftEmployeeApi: vi.fn(),
  liftEmployeesApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const liftOne = vi.mocked(liftEmployeeApi)
const liftMany = vi.mocked(liftEmployeesApi)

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

// Un bouton par déclencheur : la ligne (`lift`) et la barre de sélection (`lift` d'une liste).
function Harness({
  selection,
  onLifted,
}: {
  selection: Employee[]
  onLifted: () => void
}) {
  const row = useEmployeeRowActions({ abilities: ABILITIES })
  const bar = useEmployeesSelectionActions({
    onDeleted: vi.fn(),
    onSuspended: vi.fn(),
    onLifted,
    onAssigned: vi.fn(),
  })
  return (
    <>
      <button onClick={() => row.lift(WESTON)}>row</button>
      <button onClick={() => bar.lift(selection)}>bar</button>
    </>
  )
}

function renderHarness(selection: Employee[] = [WESTON, HUNTER]) {
  const onLifted = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness selection={selection} onLifted={onLifted} />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { onLifted, invalidate }
}

const dialog = (name: string | RegExp = EMPLOYEE.lift.title) =>
  screen.findByRole("dialog", { name })
const confirm = () =>
  fireEvent.click(
    screen.getByRole("button", { name: EMPLOYEE.button.confirmLift })
  )

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(fetchEmployeeGradesApi).mockResolvedValue([])
})

describe("Lever la suspension d'un employé (action de ligne)", () => {
  test("une confirmation s'ouvre avec le nom « Prénom Nom », sans rien lever d'avance", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))

    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent(EMPLOYEE.lift.description)
    expect(confirmation).toHaveTextContent("Dominic Weston")
    expect(liftOne).not.toHaveBeenCalled()
    expect(liftMany).not.toHaveBeenCalled()
  })

  test("confirmer appelle la route de l'employé seul, notifie et recharge la liste et la fiche", async () => {
    liftOne.mockResolvedValue(WESTON)
    const { invalidate, onLifted } = renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    confirm()

    await waitFor(() => expect(liftOne).toHaveBeenCalledWith("e1"))
    expect(liftMany).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: EMPLOYEE.success.lift,
      })
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e1"),
    })
    // Le bouton de ligne ne touche pas à la sélection de la barre.
    expect(onLifted).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("un refus (pas suspendu, rang supérieur…) : toast d'erreur avec le message, la fenêtre reste ouverte", async () => {
    liftOne.mockRejectedValue(new Conflict("Cet employé n'est pas suspendu."))
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.lift,
        description: "Cet employé n'est pas suspendu.",
      })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("« Annuler » ferme la fenêtre sans rien lever", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    fireEvent.click(screen.getByRole("button", { name: /Annuler/ }))
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(liftOne).not.toHaveBeenCalled()
  })
})

describe("Lever la suspension de plusieurs employés (sélection)", () => {
  test("la confirmation donne le nombre et les noms de la sélection", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("bar"))

    const confirmation = await dialog("Lever la suspension de 2 employés ?")
    expect(confirmation).toHaveTextContent(EMPLOYEE.lift.descriptionMany)
    expect(confirmation).toHaveTextContent("Dominic Weston et Selina Hunter")
  })

  test("un seul employé sélectionné passe par la route de l'élément", async () => {
    liftOne.mockResolvedValue(HUNTER)
    renderHarness([HUNTER])
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    confirm()
    await waitFor(() => expect(liftOne).toHaveBeenCalledWith("e2"))
    expect(liftMany).not.toHaveBeenCalled()
  })

  test("tout réussi : une seule requête avec les ids, succès, sélection vidée, fiches rechargées", async () => {
    liftMany.mockResolvedValue({ success: ["e1", "e2"], fail: [] })
    const { onLifted, invalidate } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog("Lever la suspension de 2 employés ?")
    confirm()

    await waitFor(() => expect(liftMany).toHaveBeenCalledWith(["e1", "e2"]))
    expect(liftOne).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: EMPLOYEE.success.liftMany,
      })
    )
    expect(onLifted).toHaveBeenCalledTimes(1)
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e1"),
    })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e2"),
    })
  })

  test("échec partiel : avertissement avec les raisons, seules les fiches rouvertes sont rechargées", async () => {
    liftMany.mockResolvedValue({
      success: ["e1"],
      fail: [{ id: "e2", reason: "Cet employé n'est pas suspendu." }],
    })
    const { onLifted, invalidate } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog("Lever la suspension de 2 employés ?")
    confirm()

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: EMPLOYEE.partial.liftMany,
        description: "Cet employé n'est pas suspendu.",
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e1"),
    })
    expect(invalidate).not.toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e2"),
    })
    expect(onLifted).toHaveBeenCalled()
  })

  test("rien de rouvert : toast d'erreur, une même raison une seule fois", async () => {
    const reason = "Cet employé n'est pas suspendu."
    liftMany.mockResolvedValue({
      success: [],
      fail: [
        { id: "e1", reason },
        { id: "e2", reason },
      ],
    })
    renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog("Lever la suspension de 2 employés ?")
    confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.liftMany,
        description: reason,
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })

  test("une demande refusée (permission) : toast d'erreur, fenêtre ouverte, sélection gardée", async () => {
    liftMany.mockRejectedValue(new Conflict("Impossible."))
    const { onLifted } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog("Lever la suspension de 2 employés ?")
    confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.liftMany,
        description: "Impossible.",
      })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(onLifted).not.toHaveBeenCalled()
  })
})
