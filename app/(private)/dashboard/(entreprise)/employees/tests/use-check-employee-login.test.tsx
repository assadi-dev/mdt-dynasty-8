import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict } from "@/core/http/http-errors"

import {
  LOGIN_CHECK_DELAY_MS,
  useCheckEmployeeLogin,
} from "../hooks/use-check-employee-login"
import { checkEmployeeLoginApi } from "../services/employees.api"

vi.mock("../services/employees.api", () => ({
  checkEmployeeLoginApi: vi.fn(),
}))

const checkApi = vi.mocked(checkEmployeeLoginApi)

// Ici le vrai délai (`wait`) : l'horloge est simulée, pour vérifier à la milliseconde près quand la requête
// part.
function renderCheck() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return renderHook(() => useCheckEmployeeLogin(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  })
}

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

// TanStack Query prévient React par un `setTimeout(0)` : le statut final arrive un tick après la réponse.
const settle = () => advance(1)

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  checkApi.mockResolvedValue({ email: "marc.dupont@dynasty8.us" })
})

afterEach(() => {
  vi.useRealTimers()
})

describe("useCheckEmployeeLogin — le délai de 1,5 s avant la requête", () => {
  test("le délai est de 1,5 s", () => {
    expect(LOGIN_CHECK_DELAY_MS).toBe(1500)
  })

  test("le clic met la vérification en attente tout de suite, mais la requête ne part pas", async () => {
    const { result } = renderCheck()
    expect(result.current.status).toBe("idle")

    act(() => result.current.mutate("marc.dupont"))
    await advance(0)

    expect(result.current.status).toBe("pending")
    expect(checkApi).not.toHaveBeenCalled()
  })

  test("1 499 ms après le clic : toujours rien ; à 1 500 ms : la requête part, une seule fois", async () => {
    const { result } = renderCheck()
    act(() => result.current.mutate("marc.dupont"))

    await advance(LOGIN_CHECK_DELAY_MS - 1)
    expect(checkApi).not.toHaveBeenCalled()
    expect(result.current.status).toBe("pending")

    await advance(1)
    expect(checkApi).toHaveBeenCalledTimes(1)
    expect(checkApi).toHaveBeenCalledWith("marc.dupont")
  })

  test("le résultat arrive après le délai et la réponse du serveur", async () => {
    const { result } = renderCheck()
    act(() => result.current.mutate("marc.dupont"))

    await advance(LOGIN_CHECK_DELAY_MS)
    await settle()

    expect(result.current.status).toBe("success")
    expect(result.current.data).toEqual({ email: "marc.dupont@dynasty8.us" })
  })

  test("le spinner dure donc au moins 1,5 s, même si le serveur répond tout de suite", async () => {
    const { result } = renderCheck()
    act(() => result.current.mutate("marc.dupont"))
    await advance(LOGIN_CHECK_DELAY_MS - 1)
    expect(result.current.status).toBe("pending")
  })

  test("un refus du serveur arrive lui aussi après le délai", async () => {
    checkApi.mockRejectedValue(new Conflict("Cet email est déjà utilisé."))
    const { result } = renderCheck()
    act(() => result.current.mutate("marc.dupont"))

    await advance(LOGIN_CHECK_DELAY_MS - 1)
    expect(result.current.status).toBe("pending")
    await advance(1)
    await settle()
    expect(result.current.status).toBe("error")
    expect(result.current.error).toBeInstanceOf(Conflict)
  })

  test("une nouvelle vérification refait attendre 1,5 s", async () => {
    const { result } = renderCheck()
    act(() => result.current.mutate("marc.dupont"))
    await advance(LOGIN_CHECK_DELAY_MS)
    expect(checkApi).toHaveBeenCalledTimes(1)

    act(() => result.current.mutate("marc.dupont"))
    await advance(LOGIN_CHECK_DELAY_MS - 1)
    expect(checkApi).toHaveBeenCalledTimes(1)
    await advance(1)
    expect(checkApi).toHaveBeenCalledTimes(2)
  })
})

describe("useCheckEmployeeLogin — l'annulation pendant le délai", () => {
  test("`cancel` avant la fin du délai : la requête ne part jamais", async () => {
    const { result } = renderCheck()
    act(() => result.current.mutate("marc.dupont"))
    await advance(800)

    act(() => {
      result.current.cancel()
      result.current.reset()
    })
    await advance(LOGIN_CHECK_DELAY_MS * 2)

    expect(checkApi).not.toHaveBeenCalled()
    expect(result.current.status).toBe("idle")
  })

  test("après `cancel`, une nouvelle vérification repart normalement, avec son propre délai", async () => {
    const { result } = renderCheck()
    act(() => result.current.mutate("ancien.identifiant"))
    await advance(500)
    act(() => {
      result.current.cancel()
      result.current.reset()
    })

    act(() => result.current.mutate("nouvel.identifiant"))
    await advance(LOGIN_CHECK_DELAY_MS)
    await settle()

    expect(checkApi).toHaveBeenCalledTimes(1)
    expect(checkApi).toHaveBeenCalledWith("nouvel.identifiant")
    expect(result.current.status).toBe("success")
  })

  test("`cancel` sans vérification en cours ne fait rien", async () => {
    const { result } = renderCheck()
    expect(() => act(() => result.current.cancel())).not.toThrow()
    expect(result.current.status).toBe("idle")
  })

  test("`cancel` après l'envoi de la requête ne change pas son résultat", async () => {
    const { result } = renderCheck()
    act(() => result.current.mutate("marc.dupont"))
    await advance(LOGIN_CHECK_DELAY_MS)
    act(() => result.current.cancel())
    await advance(10)
    expect(result.current.status).toBe("success")
  })

  test("la fenêtre se ferme pendant le délai (démontage) : la requête ne part pas", async () => {
    const { result, unmount } = renderCheck()
    act(() => result.current.mutate("marc.dupont"))
    await advance(600)

    unmount()
    await vi.advanceTimersByTimeAsync(LOGIN_CHECK_DELAY_MS * 2)

    expect(checkApi).not.toHaveBeenCalled()
  })
})
