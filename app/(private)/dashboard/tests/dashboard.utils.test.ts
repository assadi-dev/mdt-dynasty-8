import { describe, expect, test } from "vitest"

import {
  formatDayLabel,
  formatDollars,
  formatMonth,
  formatRate,
  formatShare,
  formatShortDate,
  formatSignedDollars,
  toIsoWeek,
  toShares,
} from "../services/dashboard.utils"

// Intl sépare les milliers par une espace insécable fine : on compare sans elle.
const plain = (text: string) => text.replace(/[  ]/g, " ")

describe("formatage du tableau de bord", () => {
  test("montants en dollars, le symbole après", () => {
    expect(plain(formatDollars(1_125_257))).toBe("1 125 257$")
    expect(plain(formatSignedDollars(16_191))).toBe("+16 191$")
    expect(plain(formatSignedDollars(-2_300))).toBe("-2 300$")
    expect(plain(formatSignedDollars(0))).toBe("0$")
  })

  test("évolutions signées et parts", () => {
    expect(plain(formatRate(0.0144))).toBe("+1,44 %")
    expect(plain(formatRate(-0.005))).toBe("-0,50 %")
    expect(plain(formatRate(0))).toBe("0,00 %")
    expect(plain(formatShare(0.81))).toBe("81 %")
  })

  test("dates de la maquette", () => {
    expect(formatShortDate("2026-09-14")).toBe("14/09/2026")
    expect(formatDayLabel(new Date(2026, 8, 19, 11, 14))).toBe(
      "Sam 19 sept 2026"
    )
    expect(formatMonth(9)).toBe("Septembre")
  })

  test("numéro de semaine ISO", () => {
    expect(toIsoWeek(new Date(2026, 8, 19))).toBe(38)
    // Le 1er janvier 2027 (vendredi) appartient à la semaine 53 de 2026.
    expect(toIsoWeek(new Date(2027, 0, 1))).toBe(53)
    expect(toIsoWeek(new Date(2027, 0, 4))).toBe(1)
  })

  test("parts de zone : fraction du total, 0 quand rien n'a été rapporté", () => {
    expect(
      toShares([
        { key: "a", amount: 81 },
        { key: "b", amount: 19 },
      ]).map((zone) => zone.share)
    ).toEqual([0.81, 0.19])
    expect(toShares([{ key: "a", amount: 0 }])[0].share).toBe(0)
  })
})
