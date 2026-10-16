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

vi.mock("next/server", () => ({ connection }))
vi.mock("next/navigation", () => ({ redirect }))
vi.mock("next/headers", () => ({ headers: vi.fn() }))
vi.mock("../auth", () => ({ auth: { api: { getSession: vi.fn() } } }))
vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { hasAdminAccount },
}))

import {
  redirectIfAdminAccountExists,
  redirectIfNoAdminAccount,
} from "../redirection"
import { ROUTES } from "../routes"

beforeEach(() => {
  connection.mockReset()
  redirect.mockClear()
  hasAdminAccount.mockReset()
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
