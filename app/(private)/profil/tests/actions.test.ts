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
const updateMyProfile = vi.hoisted(() => vi.fn())
const listMyActivities = vi.hoisted(() => vi.fn())
const getMyActivitySummary = vi.hoisted(() => vi.fn())

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { changeEmail },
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
    getMyActivitySummary.mockResolvedValue({ period: "7d", kpis: [] })
    await listActivitiesAction({ type: "sale", offset: 8 })
    await getActivitySummaryAction({ period: "7d" })
    expect(listMyActivities).toHaveBeenCalledWith({ type: "sale", offset: 8 })
    expect(getMyActivitySummary).toHaveBeenCalledWith({ period: "7d" })

    listMyActivities.mockRejectedValue(new UnauthenticatedError())
    await expect(listActivitiesAction({})).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })
})
