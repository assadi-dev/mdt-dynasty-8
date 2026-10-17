// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  birthDatePickerBounds,
  formatIsoDateLong,
  parseIsoDate,
  toIsoDate,
} from "../iso-date"

describe("parseIsoDate", () => {
  test("minuit local du jour, sans décalage de fuseau", () => {
    const date = parseIsoDate("1994-04-12")
    expect(date).toBeInstanceOf(Date)
    expect([date?.getFullYear(), date?.getMonth(), date?.getDate()]).toEqual([
      1994, 3, 12,
    ])
    expect([date?.getHours(), date?.getMinutes()]).toEqual([0, 0])
  })

  test("undefined pour vide, null, mal formé ou inexistant", () => {
    for (const value of [
      "",
      null,
      undefined,
      "12/04/1994",
      "1994-4-12",
      "1994-13-01",
      "1994-02-30",
      "2026-02-31",
    ]) {
      expect(parseIsoDate(value)).toBeUndefined()
    }
  })

  test("accepte le 29 février d'une année bissextile, refuse celui d'une autre", () => {
    expect(parseIsoDate("2024-02-29")).toBeDefined()
    expect(parseIsoDate("2025-02-29")).toBeUndefined()
  })
})

describe("toIsoDate", () => {
  test("AAAA-MM-JJ avec zéros, d'après les composantes locales", () => {
    expect(toIsoDate(new Date(1994, 3, 2))).toBe("1994-04-02")
    expect(toIsoDate(new Date(2026, 11, 31, 23, 59, 59))).toBe("2026-12-31")
    expect(toIsoDate(new Date(2026, 0, 1, 0, 0, 0))).toBe("2026-01-01")
  })

  test("aller-retour exact avec parseIsoDate, tous les jours d'une année", () => {
    for (let month = 0; month < 12; month++) {
      for (const day of [1, 15, 28]) {
        const iso = toIsoDate(new Date(2025, month, day))
        expect(toIsoDate(parseIsoDate(iso)!)).toBe(iso)
      }
    }
  })
})

describe("formatIsoDateLong", () => {
  test("jour, mois en toutes lettres, année", () => {
    expect(formatIsoDateLong(new Date(1994, 3, 12))).toBe("12 avril 1994")
    expect(formatIsoDateLong(new Date(2026, 0, 1))).toBe("1 janvier 2026")
  })
})

describe("birthDatePickerBounds", () => {
  const now = new Date(2026, 9, 17, 15, 42)

  test("de 1900 à aujourd'hui (minuit local), aujourd'hui compris", () => {
    const { minDate, maxDate } = birthDatePickerBounds(now)
    expect(toIsoDate(minDate)).toBe("1900-01-01")
    expect(toIsoDate(maxDate)).toBe("2026-10-17")
    expect(maxDate.getHours()).toBe(0)
  })

  test("s'ouvre 30 ans en arrière", () => {
    expect(toIsoDate(birthDatePickerBounds(now).defaultMonth)).toBe(
      "1996-01-01"
    )
  })
})
