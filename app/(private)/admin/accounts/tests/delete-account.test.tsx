import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { EMPLOYEE } from "@/constants/employee"
import type { Account } from "@/features/accounts/dto/schema"

import { removeEmployeeApi } from "@/app/(private)/dashboard/(entreprise)/employees/services/employees.api"
import { useAccountRowActions } from "../hooks/use-account-row-actions"
import { ACCOUNTS } from "../services/accounts.queries"

vi.mock(
  "@/app/(private)/dashboard/(entreprise)/employees/services/employees.api",
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    removeEmployeeApi: vi.fn(),
  })
)

const removeEmployee = vi.mocked(removeEmployeeApi)

const account: Account = {
  id: "u1",
  employeeId: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  photoUrl: null,
  email: "dominic.weston@dynasty8.us",
  role: { id: "r4", name: "Agent", level: 4, kind: "custom" },
  suspended: false,
  lastSignInAt: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
}

// L'action réelle de la page Comptes : elle ouvre la confirmation de la page Employés.
function Opener({ onRemoved }: { onRemoved: (id: string) => void }) {
  const { remove } = useAccountRowActions({
    onRemoved,
    abilities: {
      currentUserId: "u-admin",
      canCreate: false,
      canSuspend: false,
      canLift: false,
      canChangeRole: false,
      canResetPassword: false,
      canRevokeSessions: false,
      canEdit: false,
      canDelete: true,
    },
  })
  return (
    <button type="button" onClick={() => remove(account)}>
      supprimer
    </button>
  )
}

function renderAction() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  const onRemoved = vi.fn()
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Opener onRemoved={onRemoved} />
      </ModalProvider>
    </QueryClientProvider>
  )
  fireEvent.click(screen.getByRole("button", { name: "supprimer" }))
  return { invalidate, onRemoved }
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe("supprimer un compte", () => {
  test("la confirmation nomme le compte, supprime sa fiche (le compte part avec elle) et recharge la liste des comptes", async () => {
    removeEmployee.mockResolvedValue(undefined)
    const { invalidate, onRemoved } = renderAction()

    expect(await screen.findByRole("alertdialog")).toBeInTheDocument()
    expect(screen.getByText("Dominic Weston")).toBeInTheDocument()
    expect(
      screen.getByText(EMPLOYEE.dialog.deleteDescription)
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole("button", { name: EMPLOYEE.button.delete })
    )

    await waitFor(() => expect(removeEmployee).toHaveBeenCalledWith("e1"))
    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: ACCOUNTS.collection,
      })
    )
    // La sélection du tableau porte l'id du compte, pas celui de la fiche.
    await waitFor(() => expect(onRemoved).toHaveBeenCalledWith("u1"))
  })
})
