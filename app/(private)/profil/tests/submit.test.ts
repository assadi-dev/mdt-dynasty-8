// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

const updateProfileAction = vi.hoisted(() => vi.fn())
const changeEmailAction = vi.hoisted(() => vi.fn())
const changePassword = vi.hoisted(() => vi.fn())
const signOutEverywhereAction = vi.hoisted(() => vi.fn())
const deleteAccountAction = vi.hoisted(() => vi.fn())

vi.mock("../services/update-profile-action", () => ({ updateProfileAction }))
vi.mock("../services/change-email-action", () => ({ changeEmailAction }))
vi.mock("../services/sign-out-everywhere-action", () => ({
  signOutEverywhereAction,
}))
vi.mock("../services/delete-account-action", () => ({ deleteAccountAction }))
vi.mock("@/lib/auth-client", () => ({ authClient: { changePassword } }))

import {
  changePasswordErrorMessage,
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
    currentPassword: "ancien",
    newPassword: "nouveau-mot-de-passe",
    confirmPassword: "nouveau-mot-de-passe",
  }

  test("change le mot de passe, coupe les autres appareils, n'envoie pas la confirmation", async () => {
    changePassword.mockResolvedValue({ data: {}, error: null })
    expect(await submitPasswordChange(values)).toEqual({ ok: true })
    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: "ancien",
      newPassword: "nouveau-mot-de-passe",
      revokeOtherSessions: true,
    })
  })

  test("mot de passe actuel faux : message précis", async () => {
    changePassword.mockResolvedValue({
      data: null,
      error: {
        code: "INVALID_PASSWORD",
        message: "Invalid password",
        status: 400,
      },
    })
    expect(await submitPasswordChange(values)).toEqual({
      ok: false,
      message: "Mot de passe actuel incorrect.",
    })
  })

  test("trop de tentatives : message de patience", async () => {
    changePassword.mockResolvedValue({ data: null, error: { status: 429 } })
    const result = await submitPasswordChange(values)
    expect(result).toEqual({
      ok: false,
      message: "Trop de tentatives. Patientez une minute avant de réessayer.",
    })
  })

  test("erreur inconnue ou réseau coupé : message générique", async () => {
    changePassword.mockResolvedValue({
      data: null,
      error: { code: "AUTRE", status: 500 },
    })
    expect(await submitPasswordChange(values)).toEqual({
      ok: false,
      message: GENERIC,
    })

    changePassword.mockRejectedValue(new TypeError("Failed to fetch"))
    expect(await submitPasswordChange(values)).toEqual({
      ok: false,
      message: GENERIC,
    })
  })
})

describe("changePasswordErrorMessage", () => {
  test("lit le code, à défaut le message", () => {
    expect(changePasswordErrorMessage({ message: "INVALID_PASSWORD" })).toBe(
      "Mot de passe actuel incorrect."
    )
    expect(changePasswordErrorMessage({})).toBe(GENERIC)
  })
})
