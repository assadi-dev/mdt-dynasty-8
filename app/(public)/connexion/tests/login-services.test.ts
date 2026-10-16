import { beforeEach, describe, expect, test, vi } from "vitest"

const signInEmail = vi.hoisted(() => vi.fn())
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { email: signInEmail } },
}))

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
    expect(resolveCallbackUrl(input)).toBe("/tableau-de-bord")
  })
})

describe("loginErrorMessage", () => {
  test("traduit les codes connus", () => {
    expect(loginErrorMessage({ code: "INVALID_EMAIL_OR_PASSWORD" })).toBe(
      "Identifiant ou mot de passe incorrect."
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
      data: { user: { mustChangePassword: false } },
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
      data: { user: { mustChangePassword: false } },
      error: null,
    })
    expect(await signInWithEmail(values, "/tableau-de-bord/comptes")).toEqual({
      ok: true,
      redirectTo: "/tableau-de-bord/comptes",
    })
  })

  test("force le changement de mot de passe avant tout callbackUrl", async () => {
    signInEmail.mockResolvedValue({
      data: { user: { mustChangePassword: true } },
      error: null,
    })
    expect(await signInWithEmail(values, "/tableau-de-bord/comptes")).toEqual({
      ok: true,
      redirectTo: "/changer-mot-de-passe",
    })
  })

  test("renvoie le message d'une erreur d'authentification", async () => {
    signInEmail.mockResolvedValue({
      data: null,
      error: { status: 401, code: "INVALID_EMAIL_OR_PASSWORD" },
    })
    expect(await signInWithEmail(values, undefined)).toEqual({
      ok: false,
      message: "Identifiant ou mot de passe incorrect.",
    })
  })

  test("absorbe une panne réseau", async () => {
    signInEmail.mockRejectedValue(new TypeError("Failed to fetch"))
    const result = await signInWithEmail(values, undefined)
    expect(result.ok).toBe(false)
  })
})
