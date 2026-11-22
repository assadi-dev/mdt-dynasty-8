import { describe, expect, test } from "vitest"

import { activityWindows } from "../entities/audit-period"

const NOW = new Date("2026-11-22T15:30:00")

describe("activityWindows", () => {
  test("7 jours : aujourd'hui et les six précédents, `to` au lendemain à minuit (exclu)", () => {
    const { current } = activityWindows("7d", NOW)
    expect(current.from).toEqual(new Date("2026-11-16T00:00:00"))
    expect(current.to).toEqual(new Date("2026-11-23T00:00:00"))
  })

  test("la période précédente a la même durée et touche la période courante", () => {
    for (const [period, days] of [
      ["7d", 7],
      ["30d", 30],
      ["90d", 90],
    ] as const) {
      const { current, previous } = activityWindows(period, NOW)
      const day = 24 * 60 * 60 * 1000
      expect(previous.to).toEqual(current.from)
      // Un changement d'heure peut décaler d'une heure : on compare en jours, arrondis.
      expect(
        Math.round((current.to.getTime() - current.from.getTime()) / day)
      ).toBe(days)
      expect(
        Math.round((previous.to.getTime() - previous.from.getTime()) / day)
      ).toBe(days)
    }
  })

  test("30 jours : du 24 octobre au 22 novembre", () => {
    const { current, previous } = activityWindows("30d", NOW)
    expect(current.from).toEqual(new Date("2026-10-24T00:00:00"))
    expect(previous.from).toEqual(new Date("2026-09-24T00:00:00"))
  })

  test("traverse le changement d'année", () => {
    const { current, previous } = activityWindows(
      "7d",
      new Date("2027-01-03T08:00:00")
    )
    expect(current.from).toEqual(new Date("2026-12-28T00:00:00"))
    expect(previous.from).toEqual(new Date("2026-12-21T00:00:00"))
  })

  test("l'heure du jour n'y change rien", () => {
    expect(activityWindows("7d", new Date("2026-11-22T00:00:01"))).toEqual(
      activityWindows("7d", new Date("2026-11-22T23:59:59"))
    )
  })
})
