import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { ACCOUNT } from "@/constants/account"
import { Conflict } from "@/core/http/http-errors"
import type { Account } from "@/features/accounts/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { toast } from "@/lib/toaster"

import { ResetAccountPasswordModal } from "../components/modal/reset-account-password-modal"
import { resetAccountPasswordApi } from "../services/accounts.api"
import { toEmployeeTarget } from "../services/accounts.utils"

vi.mock("../services/accounts.api", () => ({
  resetAccountPasswordApi: vi.fn(),
  revokeAccountSessionsApi: vi.fn(),
  revokeAccountsSessionsApi: vi.fn(),
  revokeAllAccountsSessionsApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const resetPassword = vi.mocked(resetAccountPasswordApi)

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

function Opener() {
  const { open } = useModalController()
  return (
    <button
      type="button"
      onClick={() =>
        open({ components: <ResetAccountPasswordModal account={account} /> })
      }
    >
      ouvrir
    </button>
  )
}

function renderModal() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Opener />
      </ModalProvider>
    </QueryClientProvider>
  )
  fireEvent.click(screen.getByRole("button", { name: "ouvrir" }))
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe("ResetAccountPasswordModal", () => {
  test("confirmer réinitialise le mot de passe de la fiche du compte, puis le montre une fois", async () => {
    resetPassword.mockResolvedValue({ temporaryPassword: "Kx7-pLm2-Qa9" })
    renderModal()

    expect(
      await screen.findByText("Dominic Weston · dominic.weston@dynasty8.us")
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: ACCOUNT.button.confirmResetPassword })
    )

    expect(await screen.findByText("Kx7-pLm2-Qa9")).toBeInTheDocument()
    expect(resetPassword).toHaveBeenCalledWith("e1")
    expect(toast.success).toHaveBeenCalledWith({
      title: ACCOUNT.success.resetPassword,
    })

    fireEvent.click(screen.getByRole("button", { name: ACCOUNT.button.done }))
    await waitFor(() =>
      expect(screen.queryByText("Kx7-pLm2-Qa9")).not.toBeInTheDocument()
    )
  })

  test("un refus laisse la confirmation ouverte, avec le toast d'erreur", async () => {
    resetPassword.mockRejectedValue(
      new Conflict("Votre propre compte se gère depuis « Mon profil ».")
    )
    renderModal()

    fireEvent.click(
      await screen.findByRole("button", {
        name: ACCOUNT.button.confirmResetPassword,
      })
    )

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: ACCOUNT.error.resetPassword,
        description: "Votre propre compte se gère depuis « Mon profil ».",
      })
    )
    expect(
      screen.getByRole("button", { name: ACCOUNT.button.confirmResetPassword })
    ).toBeEnabled()
  })
})

describe("toEmployeeTarget", () => {
  test("les fenêtres de la page Employés visent la fiche du compte", () => {
    expect(toEmployeeTarget(account)).toEqual({
      id: "e1",
      firstName: "Dominic",
      lastName: "Weston",
      photoUrl: null,
      account: { role: account.role },
    })
  })

  test("la photo du compte suit : l'en-tête des fenêtres montre l'avatar de la fiche", () => {
    const photoUrl = "/api/v1/media?key=photos%2Femployees%2F1.jpg"
    expect(toEmployeeTarget({ ...account, photoUrl }).photoUrl).toBe(photoUrl)
  })
})
