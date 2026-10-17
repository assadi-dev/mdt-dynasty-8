// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import type { EmployeeProfile } from "@/features/employees/dto/schema"

import { profileViewFactory } from "../services/profile-view"

const NOW = new Date(2026, 9, 17, 12, 0, 0)

const profile: EmployeeProfile = {
  firstName: "Weston",
  lastName: "Dominic",
  birthDate: "1994-04-12",
  phone: "555-0142",
  grade: "Patron",
  iban: "FR7630006000011234567890189",
  gender: "male",
  sectors: ["Del Perro", "Vinewood"],
  updatedAt: new Date(2026, 8, 28, 10),
}

const account = {
  memberSince: new Date(2025, 2, 14, 10),
  lastSignInAt: new Date(2026, 9, 17, 9, 42),
  passwordChangedAt: null,
}

describe("profileViewFactory", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  test("prépare les libellés affichés côté serveur", () => {
    const view = profileViewFactory({
      email: "dominic.weston@dynasty8.us",
      account,
      profile,
      now: NOW,
    })
    expect(view).toMatchObject({
      memberSinceLabel: "14 mars 2025",
      profileUpdatedLabel: "28 sept. 2026",
      passwordAgeLabel: "Jamais modifié depuis la création du compte.",
    })
  })

  test("quatre tuiles : email, téléphone, IBAN, dernière connexion", () => {
    const { tiles } = profileViewFactory({
      email: "dominic.weston@dynasty8.us",
      account,
      profile,
      now: NOW,
    })
    expect(tiles).toEqual([
      {
        key: "email",
        label: "Adresse e-mail",
        value: "dominic.weston@dynasty8.us",
      },
      { key: "phone", label: "Téléphone", value: "555-0142" },
      {
        key: "iban",
        label: "IBAN",
        value: "FR7630006000011234567890189",
      },
      {
        key: "lastSignIn",
        label: "Dernière connexion",
        value: "Aujourd'hui, 09:42",
      },
    ])
  })

  test("un IBAN non renseigné s'affiche « — »", () => {
    const { tiles } = profileViewFactory({
      email: "dominic.weston@dynasty8.us",
      account,
      profile: { ...profile, iban: "" },
      now: NOW,
    })
    expect(tiles.find((tile) => tile.key === "iban")?.value).toBe("—")
  })

  test("un téléphone non renseigné s'affiche « — »", () => {
    const { tiles } = profileViewFactory({
      email: "dominic.weston@dynasty8.us",
      account,
      profile: { ...profile, phone: "" },
      now: NOW,
    })
    expect(tiles.find((tile) => tile.key === "phone")?.value).toBe("—")
  })
})
