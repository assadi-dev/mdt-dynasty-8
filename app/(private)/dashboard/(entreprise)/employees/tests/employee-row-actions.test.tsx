import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

import { useEmployeeRowActions } from "../hooks/use-employee-row-actions"
import { fetchEmployeeGradesApi } from "../services/employees.api"
import type { EmployeeAbilities } from "../types/employee"

vi.mock("../services/employees.api", () => ({
  removeEmployeeApi: vi.fn(),
  removeEmployeesApi: vi.fn(),
  createEmployeeApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn(),
  liftEmployeeApi: vi.fn(),
  suspendEmployeeApi: vi.fn(),
  suspendEmployeesApi: vi.fn(),
  updateEmployeeApi: vi.fn(),
  changeEmployeeRoleApi: vi.fn(),
}))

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

const EMPLOYEE_ROW: Employee = {
  id: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "ASSADI",
  sectors: [],
  zones: [],
  photoId: null,
  photoUrl: null,
  account: {
    id: "u1",
    email: "dominic.weston@dynasty8.us",
    suspended: false,
    role: { id: "r4", name: "Agent", level: 4, kind: "custom" },
  },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

// Un bouton par action, pour les déclencher comme le fait le menu « ⋮ » de la ligne.
function Harness({ abilities }: { abilities: EmployeeAbilities }) {
  const actions = useEmployeeRowActions({ abilities })
  return (
    <>
      <button onClick={() => actions.edit(EMPLOYEE_ROW)}>edit</button>
      <button onClick={() => actions.remove(EMPLOYEE_ROW)}>remove</button>
      <button onClick={() => actions.suspend(EMPLOYEE_ROW)}>suspend</button>
      <button onClick={() => actions.lift(EMPLOYEE_ROW)}>lift</button>
    </>
  )
}

function renderHarness(abilities = ABILITIES) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness abilities={abilities} />
      </ModalProvider>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(fetchEmployeeGradesApi).mockResolvedValue([
    { id: "r4", name: "Agent", level: 4, kind: "custom", assignable: true },
  ])
})

describe("useEmployeeRowActions", () => {
  test("« Modifier » ouvre la fenêtre « Modifier la fiche » avec l'employé de la ligne", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("edit"))

    const dialog = await screen.findByRole("dialog", {
      name: EMPLOYEE.form.editTitle,
    })
    expect(
      await screen.findByLabelText(new RegExp(`^${EMPLOYEE.form.lastName}`))
    ).toHaveValue("Weston")
    expect(dialog).toHaveTextContent("Dominic Weston")
    // « Prénom Nom » partout : l'avatar nomme la personne ainsi, ses initiales suivent (DW).
    expect(
      screen.getByRole("img", { name: "Dominic Weston" })
    ).toHaveTextContent("DW")
  })

  test("la fenêtre se ferme par la croix, sans requête", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("edit"))
    await screen.findByRole("dialog", { name: EMPLOYEE.form.editTitle })
    fireEvent.click(screen.getByRole("button", { name: /Fermer/ }))
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("sans `account:assign-role`, le grade de la fenêtre est verrouillé", async () => {
    renderHarness({ ...ABILITIES, canChangeRole: false })
    fireEvent.click(screen.getByText("edit"))
    await screen.findByRole("dialog", { name: EMPLOYEE.form.editTitle })
    expect(screen.getByRole("combobox", { name: /Grade/ })).toHaveAttribute(
      "data-disabled"
    )
  })

  test("« Suspendre » ouvre la fenêtre de suspension avec l'employé de la ligne", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("suspend"))

    const dialog = await screen.findByRole("dialog", {
      name: EMPLOYEE.suspend.title,
    })
    expect(dialog).toHaveTextContent("Dominic Weston")
  })

  test("« Lever la suspension » ouvre la confirmation avec l'employé de la ligne", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("lift"))

    const dialog = await screen.findByRole("dialog", {
      name: EMPLOYEE.lift.title,
    })
    expect(dialog).toHaveTextContent("Dominic Weston")
  })
})
