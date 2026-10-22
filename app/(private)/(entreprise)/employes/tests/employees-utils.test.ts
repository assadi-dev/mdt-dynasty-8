import { describe, expect, test } from "vitest"

import type { Employee } from "@/features/employees/dto/schema"

import {
  suspendDatePickerBounds,
  toLiftTitle,
  toNamesSummary,
  toSuspendDefaults,
  toSuspendDto,
  toSuspendTitle,
} from "../services/employees.utils"

// Le 22 octobre 2026, 15 h 30, heure locale.
const NOW = new Date(2026, 9, 22, 15, 30)

const person = (id: string, firstName: string, lastName: string): Employee => ({
  id,
  firstName,
  lastName,
  gender: "male",
  birthDate: "",
  phone: "",
  iban: "",
  sectors: [],
  photoId: null,
  photoUrl: null,
  account: null,
  createdAt: NOW,
  updatedAt: NOW,
})

describe("toSuspendDto", () => {
  const form = {
    reason: "Absences répétées",
    startDate: "2026-10-22",
    indefinite: false,
    endDate: "2026-10-30",
  }

  test("début d'aujourd'hui : absent (le serveur date l'instant) ; fin : le premier instant du lendemain", () => {
    const dto = toSuspendDto(form, NOW)
    expect(dto).toEqual({
      reason: "Absences répétées",
      endedAt: new Date(2026, 9, 31),
    })
    expect(dto).not.toHaveProperty("startedAt")
  })

  test("début passé : son premier instant (minuit, heure locale)", () => {
    expect(toSuspendDto({ ...form, startDate: "2026-10-19" }, NOW)).toEqual({
      reason: "Absences répétées",
      startedAt: new Date(2026, 9, 19),
      endedAt: new Date(2026, 9, 31),
    })
  })

  test("durée indéterminée : `endedAt` vaut null, quelle que soit la fin saisie", () => {
    expect(
      toSuspendDto({ ...form, indefinite: true, endDate: "2026-10-30" }, NOW)
    ).toEqual({ reason: "Absences répétées", endedAt: null })
  })

  test("le lendemain passe le mois et l'année", () => {
    expect(
      toSuspendDto({ ...form, endDate: "2026-10-31" }, NOW).endedAt
    ).toEqual(new Date(2026, 10, 1))
    expect(
      toSuspendDto({ ...form, endDate: "2026-12-31" }, NOW).endedAt
    ).toEqual(new Date(2027, 0, 1))
  })
})

describe("toSuspendDefaults", () => {
  test("le début est aujourd'hui, la fin reste à choisir (jamais indéterminée d'office)", () => {
    expect(toSuspendDefaults(NOW)).toEqual({
      reason: "",
      startDate: "2026-10-22",
      indefinite: false,
      endDate: "",
    })
  })
})

describe("suspendDatePickerBounds", () => {
  test("le début va d'un an en arrière à aujourd'hui, la fin d'aujourd'hui à cinq ans", () => {
    const { start, end } = suspendDatePickerBounds(NOW)
    expect(start.minDate).toEqual(new Date(2025, 9, 22))
    expect(start.maxDate).toEqual(new Date(2026, 9, 22))
    expect(end.minDate).toEqual(new Date(2026, 9, 22))
    expect(end.maxDate).toEqual(new Date(2031, 9, 22))
  })
})

describe("toSuspendTitle", () => {
  test("un employé ou plusieurs", () => {
    expect(toSuspendTitle(1)).toBe("Suspendre l'employé")
    expect(toSuspendTitle(3)).toBe("Suspendre 3 employés")
  })
})

describe("toLiftTitle", () => {
  test("un employé ou plusieurs", () => {
    expect(toLiftTitle(1)).toBe("Lever la suspension ?")
    expect(toLiftTitle(3)).toBe("Lever la suspension de 3 employés ?")
  })
})

describe("toNamesSummary", () => {
  const A = person("a", "Dominic", "Weston")
  const B = person("b", "Selina", "Hunter")
  const C = person("c", "Marc", "Dupont")
  const D = person("d", "Léa", "Martin")
  const E = person("e", "Paul", "Durand")

  test("les noms « Prénom Nom », au pluriel de la phrase", () => {
    expect(toNamesSummary([A])).toBe("Dominic Weston")
    expect(toNamesSummary([A, B])).toBe("Dominic Weston et Selina Hunter")
    expect(toNamesSummary([A, B, C])).toBe(
      "Dominic Weston, Selina Hunter et Marc Dupont"
    )
  })

  test("au-delà de trois noms, « et N autre(s) »", () => {
    expect(toNamesSummary([A, B, C, D])).toBe(
      "Dominic Weston, Selina Hunter, Marc Dupont et 1 autre"
    )
    expect(toNamesSummary([A, B, C, D, E])).toBe(
      "Dominic Weston, Selina Hunter, Marc Dupont et 2 autres"
    )
  })
})
