import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { ACCOUNT } from "@/constants/account"
import { EMPLOYEE } from "@/constants/employee"
import { Forbidden } from "@/core/http/http-errors"
import type { Account } from "@/features/accounts/dto/schema"
import type { Employee } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import {
  fetchEmployeeApi,
  fetchEmployeeGradesApi,
} from "@/app/(private)/dashboard/(entreprise)/employees/services/employees.api"
import { useAccountRowActions } from "../hooks/use-account-row-actions"
import { useAccountsSelectionActions } from "../hooks/use-accounts-selection-actions"
import {
  revokeAccountSessionsApi,
  revokeAccountsSessionsApi,
} from "../services/accounts.api"
import { ACCOUNTS } from "../services/accounts.queries"
import type { AccountAbilities } from "../types/account"

vi.mock("../services/accounts.api", () => ({
  resetAccountPasswordApi: vi.fn(),
  revokeAccountSessionsApi: vi.fn(),
  revokeAccountsSessionsApi: vi.fn(),
  revokeAllAccountsSessionsApi: vi.fn(),
}))
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/employes/services/employees.api",
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    fetchEmployeeApi: vi.fn(),
    fetchEmployeeGradesApi: vi.fn(),
  })
)
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const revokeSessions = vi.mocked(revokeAccountSessionsApi)
const fetchEmployee = vi.mocked(fetchEmployeeApi)

const ABILITIES: AccountAbilities = {
  currentUserId: "u-admin",
  canCreate: false,
  canSuspend: false,
  canLift: false,
  canChangeRole: false,
  canResetPassword: false,
  canRevokeSessions: true,
  canEdit: true,
  canDelete: false,
}

const account: Account = {
  id: "u1",
  employeeId: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  photoUrl: null,
  email: "dominic.weston@dynasty8.us",
  role: { id: "r4", name: "Agent", level: 4, kind: "custom" },
  suspended: false,
  lastSignInAt: new Date("2026-10-20T18:30:00Z"),
  createdAt: new Date("2026-10-01T10:00:00Z"),
}

const employee: Employee = {
  id: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "WESTON",
  sectors: [],
  zoneIds: [],
  photoId: null,
  photoUrl: null,
  account: {
    id: "u1",
    email: account.email,
    suspended: false,
    role: account.role,
  },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

function Opener({ action }: { action: "revokeSessions" | "edit" }) {
  const actions = useAccountRowActions({ abilities: ABILITIES })
  return (
    <button type="button" onClick={() => actions[action](account)}>
      ouvrir
    </button>
  )
}

function renderAction(action: "revokeSessions" | "edit") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Opener action={action} />
      </ModalProvider>
    </QueryClientProvider>
  )
  fireEvent.click(screen.getByRole("button", { name: "ouvrir" }))
  return { invalidate }
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(fetchEmployeeGradesApi).mockResolvedValue([])
})

describe("Déconnecter tous les appareils", () => {
  test("confirmer ferme les sessions de la fiche du compte, puis recharge la liste des comptes", async () => {
    revokeSessions.mockResolvedValue(undefined)
    const { invalidate } = renderAction("revokeSessions")

    expect(
      await screen.findByText(ACCOUNT.revokeSessions.description)
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: ACCOUNT.button.confirmRevokeSessions })
    )

    await waitFor(() => expect(revokeSessions).toHaveBeenCalledWith("e1"))
    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: ACCOUNTS.collection,
      })
    )
    expect(toast.success).toHaveBeenCalledWith({
      title: ACCOUNT.success.revokeSessions,
    })
  })

  test("un refus laisse la confirmation ouverte, avec le toast d'erreur", async () => {
    revokeSessions.mockRejectedValue(
      new Forbidden("Vous ne gérez que les membres de rang inférieur au vôtre.")
    )
    renderAction("revokeSessions")
    fireEvent.click(
      await screen.findByRole("button", {
        name: ACCOUNT.button.confirmRevokeSessions,
      })
    )
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: ACCOUNT.error.revokeSessions,
        description:
          "Vous ne gérez que les membres de rang inférieur au vôtre.",
      })
    )
    expect(
      screen.getByRole("button", { name: ACCOUNT.button.confirmRevokeSessions })
    ).toBeEnabled()
  })
})

describe("Modifier", () => {
  test("charge la fiche du compte, puis ouvre « Modifier la fiche » de la page Employés", async () => {
    fetchEmployee.mockResolvedValue(employee)
    renderAction("edit")

    expect(await screen.findByText(EMPLOYEE.form.editTitle)).toBeInTheDocument()
    expect(fetchEmployee).toHaveBeenCalledWith("e1", expect.anything())
    expect(screen.getByDisplayValue("WESTON")).toBeInTheDocument()
  })

  test("une lecture qui échoue propose « Réessayer »", async () => {
    fetchEmployee.mockRejectedValue(new Error("réseau"))
    renderAction("edit")
    expect(await screen.findByRole("alert")).toBeInTheDocument()
  })
})

describe("Déconnecter plusieurs comptes (sélection)", () => {
  test("un seul appel avec les fiches des comptes cochés ; échec partiel : avertissement", async () => {
    const hunter: Account = {
      ...account,
      id: "u2",
      employeeId: "e2",
      firstName: "Selina",
      lastName: "Hunter",
      email: "selina.hunter@dynasty8.us",
    }
    vi.mocked(revokeAccountsSessionsApi).mockResolvedValue({
      success: ["e1"],
      fail: [{ id: "e2", reason: "Employé introuvable." }],
    })
    const onDone = vi.fn()

    function ManyOpener() {
      const { revokeSessions } = useAccountsSelectionActions({ onDone })
      return (
        <button type="button" onClick={() => revokeSessions([account, hunter])}>
          plusieurs
        </button>
      )
    }
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { mutations: { retry: false } } })
        }
      >
        <ModalProvider>
          <ManyOpener />
        </ModalProvider>
      </QueryClientProvider>
    )
    fireEvent.click(screen.getByRole("button", { name: "plusieurs" }))

    expect(
      await screen.findByText(ACCOUNT.revokeSessions.descriptionMany)
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: ACCOUNT.button.confirmRevokeSessions })
    )

    await waitFor(() =>
      expect(revokeAccountsSessionsApi).toHaveBeenCalledWith(["e1", "e2"])
    )
    expect(revokeSessions).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: ACCOUNT.partial.revokeSessionsMany,
        description: "Employé introuvable.",
      })
    )
    expect(onDone).toHaveBeenCalled()
  })
})
