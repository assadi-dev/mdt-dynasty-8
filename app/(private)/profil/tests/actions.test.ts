// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict } from "@/core/http/http-errors"
import {
  InvalidPasswordError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"
import { z } from "zod"

const changeEmail = vi.hoisted(() => vi.fn())
const changeMyPassword = vi.hoisted(() => vi.fn())
const signOutEverywhere = vi.hoisted(() => vi.fn())
const deleteMyAccount = vi.hoisted(() => vi.fn())
const updateMyProfile = vi.hoisted(() => vi.fn())
const listMyActivities = vi.hoisted(() => vi.fn())
const getMyActivitySummary = vi.hoisted(() => vi.fn())

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: {
    changeEmail,
    changeMyPassword,
    signOutEverywhere,
    deleteMyAccount,
  },
}))
vi.mock("@/features/employees/services", () => ({
  EmployeesServicesImpl: { updateMyProfile },
}))
vi.mock("@/features/audit/services", () => ({
  AuditServicesImpl: { listMyActivities, getMyActivitySummary },
}))

import {
  getActivitySummaryAction,
  listActivitiesAction,
} from "../services/activities-action"
import { changeEmailAction } from "../services/change-email-action"
import { changePasswordAction } from "../services/change-password-action"
import { deleteAccountAction } from "../services/delete-account-action"
import { signOutEverywhereAction } from "../services/sign-out-everywhere-action"
import { updateProfileAction } from "../services/update-profile-action"

const SESSION_EXPIRED = "Votre session a expiré. Reconnectez-vous."

function validationError(message: string) {
  const result = z.string().min(5, message).safeParse("a")
  return new ValidationError(result.error!)
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe("changeEmailAction", () => {
  const dto = { newEmail: "a@b.fr", currentPassword: "secret" }

  test("réussite", async () => {
    changeEmail.mockResolvedValue({ email: "a@b.fr" })
    expect(await changeEmailAction(dto)).toEqual({ ok: true })
    expect(changeEmail).toHaveBeenCalledWith(dto)
  })

  test("les refus métier reviennent en message", async () => {
    changeEmail.mockRejectedValue(new InvalidPasswordError())
    expect(await changeEmailAction(dto)).toEqual({
      ok: false,
      message: "Mot de passe actuel incorrect.",
    })

    changeEmail.mockRejectedValue(
      new Conflict("Cette adresse e-mail est déjà utilisée.")
    )
    expect(await changeEmailAction(dto)).toEqual({
      ok: false,
      message: "Cette adresse e-mail est déjà utilisée.",
    })

    changeEmail.mockRejectedValue(validationError("Adresse email invalide."))
    expect(await changeEmailAction(dto)).toEqual({
      ok: false,
      message: "Adresse email invalide.",
    })
  })

  test("session expirée : message dédié", async () => {
    changeEmail.mockRejectedValue(new UnauthenticatedError())
    expect(await changeEmailAction(dto)).toEqual({
      ok: false,
      message: SESSION_EXPIRED,
    })
  })

  test("une autre erreur remonte (erreur serveur)", async () => {
    changeEmail.mockRejectedValue(new Error("base injoignable"))
    await expect(changeEmailAction(dto)).rejects.toThrow("base injoignable")
  })
})

describe("signOutEverywhereAction", () => {
  test("réussite, session expirée", async () => {
    signOutEverywhere.mockResolvedValue(undefined)
    expect(await signOutEverywhereAction()).toEqual({ ok: true })

    signOutEverywhere.mockRejectedValue(new UnauthenticatedError())
    expect(await signOutEverywhereAction()).toEqual({
      ok: false,
      message: SESSION_EXPIRED,
    })
  })

  test("une autre erreur remonte", async () => {
    signOutEverywhere.mockRejectedValue(new Error("boom"))
    await expect(signOutEverywhereAction()).rejects.toThrow("boom")
  })
})

describe("changePasswordAction", () => {
  const dto = { newPassword: "nouveau-mot-de-passe" }

  test("réussite : le service reçoit le nouveau mot de passe, sans mot de passe actuel", async () => {
    changeMyPassword.mockResolvedValue(undefined)
    expect(await changePasswordAction(dto)).toEqual({ ok: true })
    expect(changeMyPassword).toHaveBeenCalledWith(dto)
    expect(changeMyPassword.mock.calls[0][0]).not.toHaveProperty(
      "currentPassword"
    )
  })

  test("un mot de passe trop court revient en message", async () => {
    changeMyPassword.mockRejectedValue(validationError("8 caractères minimum."))
    expect(await changePasswordAction({ newPassword: "court" })).toEqual({
      ok: false,
      message: "8 caractères minimum.",
    })
  })

  test("session expirée : message de reconnexion", async () => {
    changeMyPassword.mockRejectedValue(new UnauthenticatedError())
    expect(await changePasswordAction(dto)).toEqual({
      ok: false,
      message: SESSION_EXPIRED,
    })
  })

  test("une autre erreur remonte", async () => {
    changeMyPassword.mockRejectedValue(new Error("boom"))
    await expect(changePasswordAction(dto)).rejects.toThrow("boom")
  })
})

describe("deleteAccountAction", () => {
  const dto = { currentPassword: "secret" }

  test("réussite", async () => {
    deleteMyAccount.mockResolvedValue(undefined)
    expect(await deleteAccountAction(dto)).toEqual({ ok: true })
    expect(deleteMyAccount).toHaveBeenCalledWith(dto)
  })

  test("les refus métier reviennent en message", async () => {
    deleteMyAccount.mockRejectedValue(new InvalidPasswordError())
    expect(await deleteAccountAction(dto)).toEqual({
      ok: false,
      message: "Mot de passe actuel incorrect.",
    })

    deleteMyAccount.mockRejectedValue(
      new Conflict("Le dernier compte Admin ne peut pas être supprimé.")
    )
    expect(await deleteAccountAction(dto)).toEqual({
      ok: false,
      message: "Le dernier compte Admin ne peut pas être supprimé.",
    })

    deleteMyAccount.mockRejectedValue(
      validationError("Saisissez votre mot de passe actuel.")
    )
    expect(await deleteAccountAction(dto)).toEqual({
      ok: false,
      message: "Saisissez votre mot de passe actuel.",
    })
  })

  test("session expirée : message dédié", async () => {
    deleteMyAccount.mockRejectedValue(new UnauthenticatedError())
    expect(await deleteAccountAction(dto)).toEqual({
      ok: false,
      message: SESSION_EXPIRED,
    })
  })

  test("une autre erreur remonte", async () => {
    deleteMyAccount.mockRejectedValue(new Error("boom"))
    await expect(deleteAccountAction(dto)).rejects.toThrow("boom")
  })
})

describe("updateProfileAction", () => {
  const dto = {
    firstName: "A",
    lastName: "B",
    birthDate: "",
    phone: "555-0142",
  }

  test("réussite, validation refusée, session expirée", async () => {
    updateMyProfile.mockResolvedValue({})
    expect(await updateProfileAction(dto)).toEqual({ ok: true })

    updateMyProfile.mockRejectedValue(
      validationError("Saisissez votre prénom.")
    )
    expect(await updateProfileAction(dto)).toEqual({
      ok: false,
      message: "Saisissez votre prénom.",
    })

    updateMyProfile.mockRejectedValue(new UnauthenticatedError())
    expect(await updateProfileAction(dto)).toEqual({
      ok: false,
      message: SESSION_EXPIRED,
    })
  })

  test("une autre erreur remonte", async () => {
    updateMyProfile.mockRejectedValue(new Error("boom"))
    await expect(updateProfileAction(dto)).rejects.toThrow("boom")
  })
})

describe("actions de lecture des activités", () => {
  test("passent les filtres au service et laissent remonter ses refus", async () => {
    listMyActivities.mockResolvedValue({
      items: [],
      total: 0,
      nextOffset: null,
    })
    getMyActivitySummary.mockResolvedValue({ from: null, to: null, kpis: [] })
    await listActivitiesAction({ types: ["sale", "rental"], offset: 8 })
    await getActivitySummaryAction({ from: "2026-11-16", to: "2026-11-22" })
    expect(listMyActivities).toHaveBeenCalledWith({
      types: ["sale", "rental"],
      offset: 8,
    })
    expect(getMyActivitySummary).toHaveBeenCalledWith({
      from: "2026-11-16",
      to: "2026-11-22",
    })

    listMyActivities.mockRejectedValue(new UnauthenticatedError())
    await expect(listActivitiesAction({})).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })
})
