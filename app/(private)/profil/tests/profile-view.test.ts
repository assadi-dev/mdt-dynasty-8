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
  position: "Patron",
  matricule: "D8-0001",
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

  test("quatre tuiles : email, téléphone, matricule, dernière connexion", () => {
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
      { key: "matricule", label: "Matricule", value: "D8-0001" },
      {
        key: "lastSignIn",
        label: "Dernière connexion",
        value: "Aujourd'hui, 09:42",
      },
    ])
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
