// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import {
  calendarDaysBetween,
  formatLastSignIn,
  formatMemberSince,
  formatPasswordAge,
  formatShortDate,
  normalizeIban,
} from "../services/format"

// Dates en heure locale : le formatage lit le fuseau local, comme à l'exécution.
const NOW = new Date(2026, 9, 17, 12, 0, 0)

describe("calendarDaysBetween", () => {
  test("compte des jours calendaires, pas des tranches de 24 h", () => {
    expect(calendarDaysBetween(NOW, new Date(2026, 9, 17, 0, 5))).toBe(0)
    // 14 h d'écart seulement, mais la veille.
    expect(calendarDaysBetween(NOW, new Date(2026, 9, 16, 22, 0))).toBe(1)
    expect(calendarDaysBetween(NOW, new Date(2026, 9, 10, 23, 59))).toBe(7)
  })
})

describe("formatLastSignIn", () => {
  test("aujourd'hui, hier, puis la date", () => {
    expect(formatLastSignIn(new Date(2026, 9, 17, 9, 42), NOW)).toBe(
      "Aujourd'hui, 09:42"
    )
    expect(formatLastSignIn(new Date(2026, 9, 16, 17, 48), NOW)).toBe(
      "Hier, 17:48"
    )
    expect(formatLastSignIn(new Date(2026, 9, 5, 18, 20), NOW)).toBe(
      "5 oct. 2026, 18:20"
    )
  })
})

describe("formatMemberSince / formatShortDate", () => {
  test("date longue et date courte en français", () => {
    expect(formatMemberSince(new Date(2025, 2, 14, 10))).toBe("14 mars 2025")
    expect(formatShortDate(new Date(2026, 8, 28, 10))).toBe("28 sept. 2026")
  })
})

describe("formatPasswordAge", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  test("jamais modifié depuis la création", () => {
    expect(formatPasswordAge(null)).toBe(
      "Jamais modifié depuis la création du compte."
    )
  })

  test("durée relative en français", () => {
    expect(formatPasswordAge(new Date(2026, 6, 1))).toBe(
      "Modifié pour la dernière fois il y a 3 mois."
    )
    expect(formatPasswordAge(new Date(2026, 9, 14))).toBe(
      "Modifié pour la dernière fois il y a 3 j."
    )
  })

  test("à l'instant : sans « il y a »", () => {
    expect(formatPasswordAge(new Date(NOW.getTime() - 5_000))).toBe(
      "Modifié pour la dernière fois à l'instant."
    )
  })
})

describe("normalizeIban", () => {
  test("collé et en majuscules, sans groupes", () => {
    expect(normalizeIban("FR7630006000011234567890189")).toBe(
      "FR7630006000011234567890189"
    )
    expect(normalizeIban("fr76 3000 6000 0112 3456 7890 189")).toBe(
      "FR7630006000011234567890189"
    )
  })

  test("ignore tout espace (insécable compris) ; vide reste vide", () => {
    expect(normalizeIban(" fr76\u00a03000\t6000 ")).toBe("FR7630006000")
    expect(normalizeIban("")).toBe("")
  })
})
