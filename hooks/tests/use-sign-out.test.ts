import { act, renderHook, waitFor } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }))
const signOut = vi.hoisted(() => vi.fn())
const toastError = vi.hoisted(() => vi.fn())

vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("@/lib/auth-client", () => ({ authClient: { signOut } }))
vi.mock("@/lib/toaster", () => ({ toast: { error: toastError } }))

import { useSignOut } from "../use-sign-out"

beforeEach(() => {
  vi.clearAllMocks()
})

test("déconnecte l'appareil courant puis renvoie vers la connexion", async () => {
  signOut.mockResolvedValue({ data: { success: true }, error: null })
  const { result } = renderHook(() => useSignOut())

  act(() => result.current.signOut())

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/connexion"))
  // Appel sans option : seule la session du cookie courant est supprimée.
  expect(signOut).toHaveBeenCalledWith()
  expect(router.refresh).toHaveBeenCalled()
  expect(toastError).not.toHaveBeenCalled()
  expect(result.current.isSigningOut).toBe(false)
})

test("en cas d'échec, affiche une erreur et reste sur la page", async () => {
  signOut.mockResolvedValue({ data: null, error: { status: 500 } })
  const { result } = renderHook(() => useSignOut())

  act(() => result.current.signOut())

  await waitFor(() => expect(toastError).toHaveBeenCalled())
  expect(router.replace).not.toHaveBeenCalled()
})
