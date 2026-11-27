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
  removeEmployeeApi,
  removeEmployeesApi,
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
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const removeOne = vi.mocked(removeEmployeeApi)
const removeMany = vi.mocked(removeEmployeesApi)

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
const SEVEN = Array.from({ length: 7 }, (_, i) =>
  person(`s${i}`, `Prénom${i}`, `Nom${i}`)
)

// Un bouton par déclencheur : la ligne (`remove`) et la barre de sélection (`remove` d'une liste).
function Harness({
  selection,
  onDeleted,
  onRemoved,
}: {
  selection: Employee[]
  onDeleted: () => void
  onRemoved: (id: string) => void
}) {
  const row = useEmployeeRowActions({ abilities: ABILITIES, onRemoved })
  const bar = useEmployeesSelectionActions({
    onDeleted,
    onSuspended: vi.fn(),
    onLifted: vi.fn(),
    onAssigned: vi.fn(),
  })
  return (
    <>
      <button onClick={() => row.remove(WESTON)}>row</button>
      <button onClick={() => bar.remove(selection)}>bar</button>
    </>
  )
}

function renderHarness(selection: Employee[] = [WESTON, HUNTER]) {
  const onDeleted = vi.fn()
  const onRemoved = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  const forget = vi.spyOn(queryClient, "removeQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness
          selection={selection}
          onDeleted={onDeleted}
          onRemoved={onRemoved}
        />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { onDeleted, onRemoved, invalidate, forget }
}

const dialog = () => screen.findByRole("alertdialog")
const confirm = () =>
  fireEvent.click(screen.getByRole("button", { name: EMPLOYEE.button.delete }))

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(fetchEmployeeGradesApi).mockResolvedValue([])
})

describe("Supprimer un employé (action de ligne)", () => {
  test("une confirmation s'ouvre avec le nom « Prénom Nom », sans rien supprimer d'avance", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))

    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent(EMPLOYEE.dialog.deleteTitle)
    expect(confirmation).toHaveTextContent(EMPLOYEE.dialog.deleteDescription)
    expect(confirmation).toHaveTextContent("Dominic Weston")
    expect(removeOne).not.toHaveBeenCalled()
    expect(removeMany).not.toHaveBeenCalled()
  })

  test("confirmer appelle la route de l'employé seul, notifie, recharge la liste et oublie la fiche", async () => {
    removeOne.mockResolvedValue(undefined)
    const { invalidate, forget, onDeleted, onRemoved } = renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    confirm()

    await waitFor(() => expect(removeOne).toHaveBeenCalledWith("e1"))
    expect(removeMany).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: EMPLOYEE.success.delete,
      })
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    // Une fiche supprimée est oubliée, pas rechargée (404 inutile).
    expect(forget).toHaveBeenCalledWith({ queryKey: EMPLOYEES.detail("e1") })
    // Le bouton de ligne ne vide pas la sélection de la barre : il en retire seulement sa ligne.
    expect(onDeleted).not.toHaveBeenCalled()
    await waitFor(() => expect(onRemoved).toHaveBeenCalledWith("e1"))
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
  })

  test("un refus (dernier Admin, sa propre fiche…) : toast d'erreur avec le message, la fenêtre reste ouverte", async () => {
    removeOne.mockRejectedValue(
      new Conflict(
        "C'est le dernier Admin : il ne peut être ni supprimé ni rétrogradé."
      )
    )
    const { onRemoved } = renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.delete,
        description:
          "C'est le dernier Admin : il ne peut être ni supprimé ni rétrogradé.",
      })
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
    // L'employé est toujours là : il reste coché.
    expect(onRemoved).not.toHaveBeenCalled()
  })

  test("« Annuler » ferme la fenêtre sans rien supprimer", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    fireEvent.click(screen.getByRole("button", { name: /Annuler/ }))
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(removeOne).not.toHaveBeenCalled()
  })
})

describe("Supprimer plusieurs employés (sélection)", () => {
  test("la confirmation donne le nombre et les noms de la sélection", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("bar"))

    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent("Supprimer 2 employés ?")
    expect(confirmation).toHaveTextContent(
      EMPLOYEE.dialog.deleteManyDescription
    )
    expect(confirmation).toHaveTextContent("Dominic Weston")
    expect(confirmation).toHaveTextContent("Selina Hunter")
  })

  test("au-delà de cinq noms, « + N autres »", async () => {
    renderHarness(SEVEN)
    fireEvent.click(screen.getByText("bar"))
    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent("Supprimer 7 employés ?")
    expect(confirmation).toHaveTextContent("Prénom4 Nom4")
    expect(confirmation).not.toHaveTextContent("Prénom5 Nom5")
    expect(confirmation).toHaveTextContent(`+ 2 ${EMPLOYEE.dialog.others}`)
  })

  test("un seul employé sélectionné passe par la route de l'élément", async () => {
    removeOne.mockResolvedValue(undefined)
    renderHarness([HUNTER])
    fireEvent.click(screen.getByText("bar"))
    expect((await dialog()).textContent).toContain(EMPLOYEE.dialog.deleteTitle)
    confirm()
    await waitFor(() => expect(removeOne).toHaveBeenCalledWith("e2"))
    expect(removeMany).not.toHaveBeenCalled()
  })

  test("tout réussi : une seule requête avec les ids, succès, sélection vidée, fiches oubliées", async () => {
    removeMany.mockResolvedValue({ success: ["e1", "e2"], fail: [] })
    const { onDeleted, invalidate, forget } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    confirm()

    await waitFor(() => expect(removeMany).toHaveBeenCalledWith(["e1", "e2"]))
    expect(removeOne).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: EMPLOYEE.success.deleteMany,
      })
    )
    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(forget).toHaveBeenCalledWith({ queryKey: EMPLOYEES.detail("e1") })
    expect(forget).toHaveBeenCalledWith({ queryKey: EMPLOYEES.detail("e2") })
  })

  test("échec partiel : avertissement avec les raisons (sans doublon), liste rechargée, seules les fiches supprimées oubliées", async () => {
    removeMany.mockResolvedValue({
      success: ["e1"],
      fail: [{ id: "e2", reason: "Employé introuvable." }],
    })
    const { onDeleted, invalidate, forget } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    confirm()

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: EMPLOYEE.partial.deleteMany,
        description: "Employé introuvable.",
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(forget).toHaveBeenCalledWith({ queryKey: EMPLOYEES.detail("e1") })
    expect(forget).not.toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e2"),
    })
    expect(onDeleted).toHaveBeenCalled()
  })

  test("rien de supprimé : toast d'erreur avec les raisons, une même raison une seule fois", async () => {
    removeMany.mockResolvedValue({
      success: [],
      fail: [
        {
          id: "e1",
          reason: "Vous ne gérez que les membres de rang inférieur au vôtre.",
        },
        {
          id: "e2",
          reason: "Vous ne gérez que les membres de rang inférieur au vôtre.",
        },
      ],
    })
    renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.deleteMany,
        description:
          "Vous ne gérez que les membres de rang inférieur au vôtre.",
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })

  test("une demande refusée (permission) : toast d'erreur, fenêtre ouverte, sélection gardée", async () => {
    removeMany.mockRejectedValue(new Conflict("Impossible."))
    const { onDeleted } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.deleteMany,
        description: "Impossible.",
      })
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    expect(onDeleted).not.toHaveBeenCalled()
  })
})
