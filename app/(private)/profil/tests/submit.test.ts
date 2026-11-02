// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

const updateProfileAction = vi.hoisted(() => vi.fn())
const changeEmailAction = vi.hoisted(() => vi.fn())
const changePasswordAction = vi.hoisted(() => vi.fn())
const changePassword = vi.hoisted(() => vi.fn())
const signOutEverywhereAction = vi.hoisted(() => vi.fn())
const deleteAccountAction = vi.hoisted(() => vi.fn())

vi.mock("../services/update-profile-action", () => ({ updateProfileAction }))
vi.mock("../services/change-email-action", () => ({ changeEmailAction }))
vi.mock("../services/change-password-action", () => ({
  changePasswordAction,
}))
vi.mock("../services/sign-out-everywhere-action", () => ({
  signOutEverywhereAction,
}))
vi.mock("../services/delete-account-action", () => ({ deleteAccountAction }))
// Garde-fou : l'endpoint `/change-password` de Better Auth exige le mot de passe actuel.
vi.mock("@/lib/auth-client", () => ({ authClient: { changePassword } }))

import {
  submitEmailChange,
  submitAccountDeletion,
  submitPasswordChange,
  submitPersonalInfo,
  submitSignOutEverywhere,
} from "../services/submit"

const GENERIC = "Enregistrement impossible. Réessayez dans un instant."

beforeEach(() => {
  vi.resetAllMocks()
})

describe("submitPersonalInfo / submitEmailChange", () => {
  const info = {
    firstName: "Weston",
    lastName: "Dominic",
    birthDate: "",
    phone: "555-0142",
  }
  const email = { newEmail: "a@b.fr", currentPassword: "secret" }

  test("relaient le résultat de la server action", async () => {
    updateProfileAction.mockResolvedValue({ ok: true })
    changeEmailAction.mockResolvedValue({ ok: false, message: "Refusé." })
    expect(await submitPersonalInfo(info)).toEqual({ ok: true })
    expect(await submitEmailChange(email)).toEqual({
      ok: false,
      message: "Refusé.",
    })
    expect(updateProfileAction).toHaveBeenCalledWith(info)
    expect(changeEmailAction).toHaveBeenCalledWith(email)
  })

  test("une action qui lève devient un message générique", async () => {
    updateProfileAction.mockRejectedValue(new Error("base injoignable"))
    changeEmailAction.mockRejectedValue(new Error("base injoignable"))
    expect(await submitPersonalInfo(info)).toEqual({
      ok: false,
      message: GENERIC,
    })
    expect(await submitEmailChange(email)).toEqual({
      ok: false,
      message: GENERIC,
    })
  })
})

describe("submitSignOutEverywhere / submitAccountDeletion", () => {
  test("relaient le résultat de la server action", async () => {
    signOutEverywhereAction.mockResolvedValue({ ok: true })
    deleteAccountAction.mockResolvedValue({
      ok: false,
      message: "Mot de passe actuel incorrect.",
    })
    expect(await submitSignOutEverywhere()).toEqual({ ok: true })
    expect(await submitAccountDeletion({ currentPassword: "x" })).toEqual({
      ok: false,
      message: "Mot de passe actuel incorrect.",
    })
    expect(deleteAccountAction).toHaveBeenCalledWith({ currentPassword: "x" })
  })

  test("une action qui lève devient un message lisible", async () => {
    signOutEverywhereAction.mockRejectedValue(new Error("base injoignable"))
    deleteAccountAction.mockRejectedValue(new Error("base injoignable"))
    expect(await submitSignOutEverywhere()).toEqual({
      ok: false,
      message: "Déconnexion impossible. Réessayez dans un instant.",
    })
    expect(await submitAccountDeletion({ currentPassword: "x" })).toEqual({
      ok: false,
      message: "Suppression impossible. Réessayez dans un instant.",
    })
  })
})

describe("submitPasswordChange", () => {
  const values = {
    newPassword: "nouveau-mot-de-passe",
    confirmPassword: "nouveau-mot-de-passe",
  }

  test("change le mot de passe sans en demander l'actuel, n'envoie pas la confirmation", async () => {
    changePasswordAction.mockResolvedValue({ ok: true })
    expect(await submitPasswordChange(values)).toEqual({ ok: true })
    expect(changePasswordAction).toHaveBeenCalledWith({
      newPassword: "nouveau-mot-de-passe",
    })
    expect(changePasswordAction.mock.calls[0][0]).not.toHaveProperty(
      "currentPassword"
    )
    expect(changePasswordAction.mock.calls[0][0]).not.toHaveProperty(
      "confirmPassword"
    )
  })

  test("ne passe plus par l'endpoint Better Auth, qui exige le mot de passe actuel", async () => {
    changePasswordAction.mockResolvedValue({ ok: true })
    await submitPasswordChange(values)
    expect(changePassword).not.toHaveBeenCalled()
  })

  test("un refus de l'action revient tel quel", async () => {
    changePasswordAction.mockResolvedValue({
      ok: false,
      message: "Votre session a expiré. Reconnectez-vous.",
    })
    expect(await submitPasswordChange(values)).toEqual({
      ok: false,
      message: "Votre session a expiré. Reconnectez-vous.",
    })
  })

  test("action qui lève (base injoignable, réseau coupé) : message générique", async () => {
    changePasswordAction.mockRejectedValue(new Error("boom"))
    expect(await submitPasswordChange(values)).toEqual({
      ok: false,
      message: GENERIC,
    })
  })
})
