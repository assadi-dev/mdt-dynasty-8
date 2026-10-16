import { beforeEach, describe, expect, test, vi } from "vitest"

const createAdminAction = vi.hoisted(() => vi.fn())
const signInEmail = vi.hoisted(() => vi.fn())

vi.mock("../services/create-admin-action", () => ({ createAdminAction }))
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { email: signInEmail } },
}))

import { createAdmin } from "../services/create-admin"

const values = {
  name: "Jean Dupont",
  email: "jean.dupont@exemple.fr",
  password: " un mot de passe libre ",
  confirmPassword: " un mot de passe libre ",
}

beforeEach(() => {
  createAdminAction.mockReset()
  signInEmail.mockReset()
})

describe("createAdmin : création puis connexion immédiate", () => {
  test("connecte l'Admin créé et va au tableau de bord", async () => {
    createAdminAction.mockResolvedValue({ ok: true })
    signInEmail.mockResolvedValue({ data: {}, error: null })

    expect(await createAdmin(values)).toEqual({
      ok: true,
      redirectTo: "/dashboard",
    })
    // Le mot de passe part tel que saisi (espaces compris), l'email aussi.
    expect(signInEmail).toHaveBeenCalledWith({
      email: "jean.dupont@exemple.fr",
      password: " un mot de passe libre ",
    })
  })

  test("n'envoie pas la confirmation à la server action", async () => {
    createAdminAction.mockResolvedValue({ ok: true })
    signInEmail.mockResolvedValue({ data: {}, error: null })
    await createAdmin(values)
    expect(createAdminAction).toHaveBeenCalledWith({
      name: "Jean Dupont",
      email: "jean.dupont@exemple.fr",
      password: " un mot de passe libre ",
    })
  })

  test("session refusée : le compte existe, retour à la connexion", async () => {
    createAdminAction.mockResolvedValue({ ok: true })
    signInEmail.mockResolvedValue({ data: null, error: { status: 403 } })
    expect(await createAdmin(values)).toEqual({
      ok: true,
      redirectTo: "/connexion",
    })
  })

  test("panne réseau à la connexion : même repli, sans erreur", async () => {
    createAdminAction.mockResolvedValue({ ok: true })
    signInEmail.mockRejectedValue(new TypeError("Failed to fetch"))
    expect(await createAdmin(values)).toEqual({
      ok: true,
      redirectTo: "/connexion",
    })
  })

  test("création refusée : renvoyée telle quelle, aucune connexion tentée", async () => {
    createAdminAction.mockResolvedValue({
      ok: false,
      message: "Un compte Admin existe déjà. Rendez-vous sur la connexion.",
    })
    expect(await createAdmin(values)).toEqual({
      ok: false,
      message: "Un compte Admin existe déjà. Rendez-vous sur la connexion.",
    })
    expect(signInEmail).not.toHaveBeenCalled()
  })

  test("panne de la server action : message générique, aucune connexion", async () => {
    createAdminAction.mockRejectedValue(new Error("500"))
    const result = await createAdmin(values)
    expect(result).toEqual({
      ok: false,
      message: "Création impossible. Réessayez dans un instant.",
    })
    expect(signInEmail).not.toHaveBeenCalled()
  })
})
