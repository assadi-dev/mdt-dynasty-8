import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { stubImageLoading } from "@/components/shared/Avatars/tests/fake-image"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { EMPLOYEE } from "@/constants/employee"
import { Conflict } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { useChangeEmployeeRoleModal } from "../hooks/use-change-employee-role-modal"
import { useEmployeeRowActions } from "../hooks/use-employee-row-actions"
import {
  changeEmployeeRoleApi,
  changeEmployeesRoleApi,
  fetchEmployeeGradesApi,
} from "../services/employees.api"
import { EMPLOYEES } from "../services/employees.queries"
import type { EmployeeAbilities } from "../types/employee"

vi.mock("../services/employees.api", () => ({
  createEmployeeApi: vi.fn(),
  updateEmployeeApi: vi.fn(),
  changeEmployeeRoleApi: vi.fn(),
  changeEmployeesRoleApi: vi.fn(),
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

const roleApi = vi.mocked(changeEmployeeRoleApi)
const fetchGrades = vi.mocked(fetchEmployeeGradesApi)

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

// Le grade actuel (Manager) n'est pas `assignable`, ni Patron : seuls Agent et Stagiaire le sont.
const GRADES = [
  {
    id: "r1",
    name: "Patron",
    level: 2,
    kind: "default" as const,
    assignable: false,
  },
  {
    id: "r3",
    name: "Manager",
    level: 3,
    kind: "custom" as const,
    assignable: false,
  },
  {
    id: "r4",
    name: "Agent",
    level: 4,
    kind: "custom" as const,
    assignable: true,
  },
  {
    id: "r5",
    name: "Employé",
    level: 5,
    kind: "default" as const,
    assignable: true,
  },
  {
    id: "r6",
    name: "Stagiaire",
    level: 6,
    kind: "custom" as const,
    assignable: true,
  },
]

const WESTON: Employee = {
  id: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "",
  sectors: [],
  zones: [],
  photoId: null,
  photoUrl: null,
  account: {
    id: "u1",
    email: "dominic.weston@dynasty8.us",
    suspended: false,
    role: { id: "r3", name: "Manager", level: 3, kind: "custom" },
  },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

function Harness({ employee = WESTON }: { employee?: Employee }) {
  const actions = useEmployeeRowActions({ abilities: ABILITIES })
  return <button onClick={() => actions.changeRole(employee)}>open</button>
}

function renderHarness(employee?: Employee) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness employee={employee} />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { invalidate }
}

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

const openDialog = async () => {
  fireEvent.click(screen.getByText("open"))
  return screen.findByRole("dialog", { name: EMPLOYEE.changeRole.title })
}
const select = () =>
  screen.getByRole("combobox", { name: new RegExp(EMPLOYEE.changeRole.next) })
const ready = () =>
  waitFor(() => expect(select()).not.toHaveAttribute("data-disabled"))
const confirm = () =>
  fireEvent.click(
    screen.getByRole("button", { name: EMPLOYEE.button.submitChangeRole })
  )

async function chooseGrade(label: string) {
  await ready()
  press(select())
  press(await screen.findByRole("option", { name: label }))
}

beforeEach(() => {
  vi.resetAllMocks()
  fetchGrades.mockResolvedValue(GRADES)
})

describe("Attribuer un grade (action de ligne)", () => {
  test("la fenêtre nomme l'employé « Prénom Nom » et affiche son grade actuel", async () => {
    renderHarness()
    const dialog = await openDialog()

    expect(dialog).toHaveTextContent("Dominic Weston")
    expect(within(dialog).getByText(EMPLOYEE.changeRole.current)).toBeVisible()
    expect(within(dialog).getByText("Manager")).toBeVisible()
    expect(roleApi).not.toHaveBeenCalled()
  })

  test("le select propose les grades attribuables, sans le grade actuel ni ceux qu'on ne peut pas donner", async () => {
    renderHarness()
    await openDialog()
    await ready()
    press(select())

    expect(
      (await screen.findAllByRole("option")).map((option) => option.textContent)
    ).toEqual(["Agent · Rang 04", "Employé · Rang 05", "Stagiaire · Rang 06"])
  })

  test("confirmer sans choisir de grade affiche l'erreur du champ, sans requête", async () => {
    renderHarness()
    await openDialog()
    await ready()
    confirm()

    expect(await screen.findByText("Choisissez un grade.")).toBeInTheDocument()
    expect(roleApi).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  test("confirmer envoie le grade choisi, notifie, recharge la liste, la fiche et le trombinoscope, puis ferme", async () => {
    roleApi.mockResolvedValue(WESTON)
    const { invalidate } = renderHarness()
    await openDialog()
    await chooseGrade("Agent · Rang 04")
    confirm()

    await waitFor(() =>
      expect(roleApi).toHaveBeenCalledWith("e1", { roleId: "r4" })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: EMPLOYEE.success.changeRole,
      })
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e1"),
    })
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("un refus (rang, dernier Admin…) : toast d'erreur avec le message, la fenêtre et le choix restent", async () => {
    roleApi.mockRejectedValue(
      new Conflict("Le dernier Admin ne peut pas être rétrogradé.")
    )
    renderHarness()
    await openDialog()
    await chooseGrade("Stagiaire · Rang 06")
    confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.changeRole,
        description: "Le dernier Admin ne peut pas être rétrogradé.",
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(select()).toHaveTextContent("Stagiaire · Rang 06")
  })

  test("la croix ferme la fenêtre sans rien attribuer", async () => {
    renderHarness()
    await openDialog()
    fireEvent.click(screen.getByRole("button", { name: /Fermer/ }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(roleApi).not.toHaveBeenCalled()
  })
})

describe("Attribuer un grade à plusieurs employés (sélection)", () => {
  const HUNTER = {
    ...WESTON,
    id: "e2",
    firstName: "Selina",
    lastName: "Hunter",
  }
  const onChanged = vi.fn()

  function ManyHarness() {
    const request = useChangeEmployeeRoleModal()
    return (
      <button onClick={() => request([WESTON, HUNTER], onChanged)}>
        open many
      </button>
    )
  }

  function renderMany() {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
    render(
      <QueryClientProvider client={queryClient}>
        <ModalProvider>
          <ManyHarness />
        </ModalProvider>
      </QueryClientProvider>
    )
    fireEvent.click(screen.getByText("open many"))
  }

  test("la fenêtre compte et nomme les employés, sans « grade actuel »", async () => {
    renderMany()
    const dialog = await screen.findByRole("dialog", {
      name: `${EMPLOYEE.changeRole.titleMany} 2 employés`,
    })
    expect(dialog).toHaveTextContent("Dominic Weston")
    expect(dialog).toHaveTextContent("Selina Hunter")
    expect(within(dialog).queryByText(EMPLOYEE.changeRole.current)).toBeNull()
  })

  test("confirmer envoie un seul appel avec tous les ids et le grade, vide la sélection et ferme ; échec partiel : avertissement", async () => {
    vi.mocked(changeEmployeesRoleApi).mockResolvedValue({
      success: ["e1"],
      fail: [{ id: "e2", reason: "C'est le dernier Admin." }],
    })
    renderMany()
    await screen.findByRole("dialog")
    await chooseGrade("Agent · Rang 04")
    confirm()

    await waitFor(() =>
      expect(changeEmployeesRoleApi).toHaveBeenCalledWith(["e1", "e2"], "r4")
    )
    expect(roleApi).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: EMPLOYEE.partial.changeRoleMany,
        description: "C'est le dernier Admin.",
      })
    )
    expect(onChanged).toHaveBeenCalled()
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })
})

describe("Attribuer un grade : l'avatar de l'en-tête", () => {
  const PHOTO = "https://stockage.test/photos/employees/1.jpg?signature=abc"
  const header = async () =>
    within(await openDialog()).getByRole("img", { name: "Dominic Weston" })

  afterEach(() => vi.unstubAllGlobals())

  test("la photo de l'employé, quand il en a une", async () => {
    stubImageLoading("load")
    renderHarness({ ...WESTON, photoUrl: PHOTO })

    const avatar = await header()
    await waitFor(() =>
      expect(avatar.querySelector("img")).toHaveAttribute("src", PHOTO)
    )
    expect(within(avatar).queryByText("DW")).not.toBeInTheDocument()
  })

  test("ses initiales sans photo", async () => {
    stubImageLoading("load")
    renderHarness()

    const avatar = await header()
    expect(within(avatar).getByText("DW")).toBeInTheDocument()
    expect(avatar.querySelector("img")).not.toBeInTheDocument()
  })

  test("ses initiales si la photo ne charge pas", async () => {
    stubImageLoading("error")
    renderHarness({ ...WESTON, photoUrl: PHOTO })

    const avatar = await header()
    await waitFor(() =>
      expect(within(avatar).getByText("DW")).toBeInTheDocument()
    )
    expect(avatar.querySelector("img")).not.toBeInTheDocument()
  })
})
