// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

const connection = vi.hoisted(() => vi.fn())
const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    // Comme le vrai `redirect` de Next : il interrompt le rendu en levant.
    throw new Error(`NEXT_REDIRECT:${url}`)
  })
)
const hasAdminAccount = vi.hoisted(() => vi.fn())
const getSession = vi.hoisted(() => vi.fn())
const requestHeaders = vi.hoisted(
  () => new Headers({ cookie: "dynasty8.session_token=abc" })
)

vi.mock("next/server", () => ({ connection }))
vi.mock("next/navigation", () => ({ redirect }))
vi.mock("next/headers", () => ({ headers: vi.fn(async () => requestHeaders) }))
vi.mock("../auth", () => ({ auth: { api: { getSession } } }))
vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { hasAdminAccount },
}))

import {
  isAlreadyLogged,
  redirectIfAdminAccountExists,
  redirectIfNoAdminAccount,
} from "../redirection"
import { ROUTES } from "../routes"

beforeEach(() => {
  connection.mockReset()
  redirect.mockClear()
  hasAdminAccount.mockReset()
  getSession.mockReset()
})

describe("redirectIfNoAdminAccount", () => {
  test("laisse passer quand un compte Admin existe", async () => {
    hasAdminAccount.mockResolvedValue(true)
    await expect(redirectIfNoAdminAccount()).resolves.toBeUndefined()
    expect(redirect).not.toHaveBeenCalled()
  })

  test("redirige vers la création de l'Admin quand il n'y en a aucun", async () => {
    hasAdminAccount.mockResolvedValue(false)
    await expect(redirectIfNoAdminAccount()).rejects.toThrow(
      `NEXT_REDIRECT:${ROUTES.createAdmin}`
    )
    expect(redirect).toHaveBeenCalledWith("/creer-admin")
  })

  test("sort du prérendu (`connection`) avant d'interroger la base", async () => {
    hasAdminAccount.mockResolvedValue(true)
    await redirectIfNoAdminAccount()
    expect(connection).toHaveBeenCalledTimes(1)
    expect(connection.mock.invocationCallOrder[0]).toBeLessThan(
      hasAdminAccount.mock.invocationCallOrder[0]
    )
  })

  test("interroge la base à chaque appel (aucun cache)", async () => {
    hasAdminAccount.mockResolvedValue(true)
    await redirectIfNoAdminAccount()
    await redirectIfNoAdminAccount()
    expect(hasAdminAccount).toHaveBeenCalledTimes(2)
  })

  test("ne masque pas une panne de base par une redirection", async () => {
    hasAdminAccount.mockRejectedValue(new Error("connexion refusée"))
    await expect(redirectIfNoAdminAccount()).rejects.toThrow(
      "connexion refusée"
    )
    expect(redirect).not.toHaveBeenCalled()
  })
})

describe("redirectIfAdminAccountExists", () => {
  test("laisse passer tant qu'aucun compte Admin n'existe", async () => {
    hasAdminAccount.mockResolvedValue(false)
    await expect(redirectIfAdminAccountExists()).resolves.toBeUndefined()
    expect(redirect).not.toHaveBeenCalled()
  })

  test("renvoie vers la connexion dès qu'un Admin existe", async () => {
    hasAdminAccount.mockResolvedValue(true)
    await expect(redirectIfAdminAccountExists()).rejects.toThrow(
      `NEXT_REDIRECT:${ROUTES.signIn}`
    )
    expect(redirect).toHaveBeenCalledWith("/connexion")
  })

  test("sort du prérendu avant d'interroger la base, à chaque appel", async () => {
    hasAdminAccount.mockResolvedValue(false)
    await redirectIfAdminAccountExists()
    await redirectIfAdminAccountExists()
    expect(connection).toHaveBeenCalledTimes(2)
    expect(hasAdminAccount).toHaveBeenCalledTimes(2)
    expect(connection.mock.invocationCallOrder[0]).toBeLessThan(
      hasAdminAccount.mock.invocationCallOrder[0]
    )
  })

  test("ne masque pas une panne de base par une redirection", async () => {
    hasAdminAccount.mockRejectedValue(new Error("connexion refusée"))
    await expect(redirectIfAdminAccountExists()).rejects.toThrow(
      "connexion refusée"
    )
    expect(redirect).not.toHaveBeenCalled()
  })

  test("les deux gardes sont exactement opposées", async () => {
    for (const adminExists of [true, false]) {
      hasAdminAccount.mockResolvedValue(adminExists)
      redirect.mockClear()
      const outcomes = await Promise.allSettled([
        redirectIfNoAdminAccount(),
        redirectIfAdminAccountExists(),
      ])
      // Exactement une des deux redirige : jamais deux, jamais zéro (sinon boucle ou trou).
      expect(outcomes.filter((o) => o.status === "rejected")).toHaveLength(1)
    }
  })
})

describe("isAlreadyLogged", () => {
  test("laisse voir la connexion sans session", async () => {
    getSession.mockResolvedValue(null)
    await expect(isAlreadyLogged()).resolves.toBeUndefined()
    expect(redirect).not.toHaveBeenCalled()
  })

  test("renvoie vers le tableau de bord quand une session existe", async () => {
    getSession.mockResolvedValue({ user: { id: "user-id" }, session: {} })
    await expect(isAlreadyLogged()).rejects.toThrow(
      `NEXT_REDIRECT:${ROUTES.dashboard}`
    )
    expect(redirect).toHaveBeenCalledWith("/dashboard")
  })

  test("lit la session de la requête en cours (ses cookies)", async () => {
    getSession.mockResolvedValue(null)
    await isAlreadyLogged()
    expect(getSession).toHaveBeenCalledWith({ headers: requestHeaders })
  })

  test("une panne de lecture de la session n'est pas prise pour une session", async () => {
    getSession.mockRejectedValue(new Error("base injoignable"))
    await expect(isAlreadyLogged()).rejects.toThrow("base injoignable")
    expect(redirect).not.toHaveBeenCalled()
  })
})
