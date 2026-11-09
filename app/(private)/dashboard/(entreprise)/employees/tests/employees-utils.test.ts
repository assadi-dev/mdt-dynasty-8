import { describe, expect, test } from "vitest"

import type { Employee } from "@/features/employees/dto/schema"

import {
  formatEmployeeZones,
  suspendDatePickerBounds,
  toCreateEmployeeDto,
  toEditEmployeeDefaults,
  toLiftTitle,
  toNamesSummary,
  toProfileChanges,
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
  zones: [],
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

describe("téléphone « 555-XXXX » : quatre chiffres dans le formulaire, numéro entier à l'envoi", () => {
  const withPhone = (phone: string): Employee => ({
    ...person("e1", "Dominic", "Weston"),
    phone,
    iban: "ASSADI",
  })

  test("toEditEmployeeDefaults n'affiche que les quatre chiffres du numéro", () => {
    expect(toEditEmployeeDefaults(withPhone("555-0101")).phone).toBe("0101")
    expect(toEditEmployeeDefaults(withPhone("555 1728")).phone).toBe("1728")
  })

  test("un numéro plus court ou plus long garde tous ses chiffres : aucune longueur n'est imposée", () => {
    expect(toEditEmployeeDefaults(withPhone("555-172")).phone).toBe("172")
    expect(toEditEmployeeDefaults(withPhone("555-12345")).phone).toBe("12345")
  })

  test("un numéro qui ne commence pas par 555, ou qui n'a rien après, donne un champ vide, jamais une valeur devinée", () => {
    for (const phone of [
      "",
      "06 12 34 56 78",
      "556-1728",
      "1728",
      "555",
      "555-",
    ]) {
      expect(toEditEmployeeDefaults(withPhone(phone)).phone).toBe("")
    }
  })

  test("toProfileChanges envoie le numéro entier quand les quatre chiffres changent", () => {
    const initial = toEditEmployeeDefaults(withPhone("555-0101"))
    const { roleId: _roleId, ...profileInitial } = initial
    expect(
      toProfileChanges({ ...profileInitial, phone: "0000" }, profileInitial)
    ).toEqual({
      phone: "555-0000",
    })
  })

  test("un numéro inchangé n'est pas renvoyé (écriture ancienne comprise : « 555 0101 » reste tel quel)", () => {
    for (const stored of ["555-0101", "555 0101", "(555) 0101"]) {
      const { roleId: _roleId, ...profileInitial } = toEditEmployeeDefaults(
        withPhone(stored)
      )
      expect(
        toProfileChanges({ ...profileInitial }, profileInitial)
      ).toBeUndefined()
    }
  })

  test("le numéro et un autre champ modifiés partent ensemble, le numéro entier", () => {
    const { roleId: _roleId, ...profileInitial } = toEditEmployeeDefaults(
      withPhone("555-0101")
    )
    expect(
      toProfileChanges(
        { ...profileInitial, phone: "9999", lastName: "Dupont" },
        profileInitial
      )
    ).toEqual({ lastName: "Dupont", phone: "555-9999" })
  })

  test("toCreateEmployeeDto complète le numéro et ne touche à rien d'autre", () => {
    const values = {
      lastName: "Dupont",
      firstName: "Marc",
      gender: "male" as const,
      roleId: "r6",
      phone: "0101",
      iban: "DUPONT",
      login: "marc.dupont",
      password: "Motdepasse1",
      birthDate: "",
      sectors: [],
      zoneIds: [],
    }
    expect(toCreateEmployeeDto(values)).toEqual({
      ...values,
      phone: "555-0101",
    })
    // L'entrée n'est pas modifiée.
    expect(values.phone).toBe("0101")
  })
})

describe("formatEmployeeZones", () => {
  test("les noms des zones à la suite, séparés par une virgule, dans l'ordre reçu", () => {
    expect(
      formatEmployeeZones([
        { id: "zone-nord", name: "Nord" },
        { id: "zone-sud", name: "Sud" },
      ])
    ).toBe("Nord, Sud")
    expect(formatEmployeeZones([{ id: "zone-sud", name: "Sud" }])).toBe("Sud")
  })

  test("aucune zone : une chaîne vide (l'appelant écrit « Non affecté »)", () => {
    expect(formatEmployeeZones([])).toBe("")
  })
})
