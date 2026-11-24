import { beforeEach, describe, expect, test, vi } from "vitest"

const signInEmail = vi.hoisted(() => vi.fn())
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { email: signInEmail } },
}))

import { APP_PAGES } from "@/core/page-and-routes"

import {
  loginErrorMessage,
  resolveCallbackUrl,
  signInWithEmail,
} from "../services/login"

const values = {
  email: "jean.dupont@dynasty8.us",
  password: "mot-de-passe-12345",
  rememberMe: true,
}

// Accolades obligatoires : un hook qui renvoie une fonction la voit exécutée comme nettoyage.
beforeEach(() => {
  signInEmail.mockReset()
})

describe("resolveCallbackUrl", () => {
  test.each([
    ["/tableau-de-bord/comptes", "/tableau-de-bord/comptes"],
    ["/tableau-de-bord?onglet=2", "/tableau-de-bord?onglet=2"],
  ])("garde le chemin interne %s", (input, expected) => {
    expect(resolveCallbackUrl(input)).toBe(expected)
  })

  test.each([
    undefined,
    "",
    "https://exemple.fr",
    "//exemple.fr",
    "/\\exemple.fr",
    "javascript:alert(1)",
    "tableau-de-bord",
  ])("retombe sur le back-office pour %s", (input) => {
    expect(resolveCallbackUrl(input)).toBe(APP_PAGES.dashboard.path)
  })
})

describe("loginErrorMessage", () => {
  test("traduit les codes connus", () => {
    expect(loginErrorMessage({ code: "INVALID_EMAIL_OR_PASSWORD" })).toBe(
      "Email ou mot de passe incorrect."
    )
    expect(loginErrorMessage({ message: "ACCOUNT_BLOCKED" })).toMatch(/bloqué/)
    expect(loginErrorMessage({ message: "ACCOUNT_ARCHIVED" })).toMatch(
      /n'existe plus/
    )
  })

  test("signale la limitation de débit", () => {
    expect(loginErrorMessage({ status: 429 })).toMatch(/Trop de tentatives/)
  })

  test("ne laisse jamais fuiter un message inconnu", () => {
    expect(loginErrorMessage({ message: "select * from user" })).toBe(
      "Connexion impossible. Réessayez dans un instant."
    )
  })
})

describe("signInWithEmail", () => {
  test("transmet « se souvenir de moi » à Better Auth", async () => {
    signInEmail.mockResolvedValue({
      data: { user: {} },
      error: null,
    })
    await signInWithEmail(values, undefined)
    expect(signInEmail).toHaveBeenCalledWith({
      email: values.email,
      password: values.password,
      rememberMe: true,
    })
  })

  test("redirige vers le callbackUrl interne", async () => {
    signInEmail.mockResolvedValue({
      data: { user: {} },
      error: null,
    })
    expect(await signInWithEmail(values, "/tableau-de-bord/comptes")).toEqual({
      ok: true,
      redirectTo: "/tableau-de-bord/comptes",
    })
  })

  test("renvoie le message d'une erreur d'authentification", async () => {
    signInEmail.mockResolvedValue({
      data: null,
      error: { status: 401, code: "INVALID_EMAIL_OR_PASSWORD" },
    })
    expect(await signInWithEmail(values, undefined)).toEqual({
      ok: false,
      message: "Email ou mot de passe incorrect.",
    })
  })

  test("absorbe une panne réseau", async () => {
    signInEmail.mockRejectedValue(new TypeError("Failed to fetch"))
    const result = await signInWithEmail(values, undefined)
    expect(result.ok).toBe(false)
  })
})

describe("connexion ouverte par un assistant IA (MCP)", () => {
  test("oauthContinuationUrl : l'adresse du serveur d'autorisation, sinon rien", async () => {
    const { oauthContinuationUrl } = await import("../services/login")
    expect(
      oauthContinuationUrl({ redirect: true, url: "/autorisation?client_id=x" })
    ).toBe("/autorisation?client_id=x")
    expect(
      oauthContinuationUrl({ redirect: false, token: "t" })
    ).toBeUndefined()
    expect(oauthContinuationUrl({ redirect: true })).toBeUndefined()
    expect(oauthContinuationUrl(null)).toBeUndefined()
    expect(oauthContinuationUrl(undefined)).toBeUndefined()
  })

  test("signInWithEmail suit la reprise du flux OAuth au lieu du tableau de bord", async () => {
    signInEmail.mockResolvedValue({
      data: { redirect: true, url: "/autorisation?client_id=claude" },
      error: null,
    })
    expect(await signInWithEmail(values, undefined)).toEqual({
      ok: true,
      redirectTo: "/autorisation?client_id=claude",
    })
  })
})
