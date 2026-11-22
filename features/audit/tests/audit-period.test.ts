import { describe, expect, test } from "vitest"

import { activityWindows } from "../entities/audit-period"

const NOW = new Date("2026-11-22T15:30:00")

describe("activityWindows", () => {
  test("une plage : `from` à minuit, `to` au lendemain à minuit (le jour entier, exclu)", () => {
    const { current } = activityWindows(
      { from: "2026-11-16", to: "2026-11-22" },
      NOW
    )
    expect(current.from).toEqual(new Date("2026-11-16T00:00:00"))
    expect(current.to).toEqual(new Date("2026-11-23T00:00:00"))
  })

  test("la période précédente a la même durée et touche la période demandée", () => {
    const { previous } = activityWindows(
      { from: "2026-11-16", to: "2026-11-22" },
      NOW
    )
    expect(previous).toEqual({
      from: new Date("2026-11-09T00:00:00"),
      to: new Date("2026-11-16T00:00:00"),
    })
  })

  test("un seul jour : la veille est la période précédente", () => {
    const { current, previous } = activityWindows(
      { from: "2026-11-22", to: "2026-11-22" },
      NOW
    )
    expect(current.to).toEqual(new Date("2026-11-23T00:00:00"))
    expect(previous).toEqual({
      from: new Date("2026-11-21T00:00:00"),
      to: new Date("2026-11-22T00:00:00"),
    })
  })

  test("un mois entier : un mois de 30 jours précède un mois de 30 jours", () => {
    const { previous } = activityWindows(
      { from: "2026-11-01", to: "2026-11-30" },
      NOW
    )
    expect(previous?.from).toEqual(new Date("2026-10-02T00:00:00"))
    expect(previous?.to).toEqual(new Date("2026-11-01T00:00:00"))
  })

  test("sans fin : la plage court jusqu'à la fin d'aujourd'hui, la période précédente a sa durée", () => {
    const { current, previous } = activityWindows({ from: "2026-11-16" }, NOW)
    expect(current.to).toBeNull()
    // Du 16 au 22 novembre, aujourd'hui compris : 7 jours.
    expect(previous).toEqual({
      from: new Date("2026-11-09T00:00:00"),
      to: new Date("2026-11-16T00:00:00"),
    })
  })

  test("sans début (toute la période, ou « jusqu'au ») : aucune période précédente", () => {
    expect(activityWindows({}, NOW)).toEqual({
      current: { from: null, to: null },
      previous: null,
    })
    const untilOnly = activityWindows({ to: "2026-11-20" }, NOW)
    expect(untilOnly.current.to).toEqual(new Date("2026-11-21T00:00:00"))
    expect(untilOnly.previous).toBeNull()
  })

  test("traverse le changement d'année", () => {
    const { previous } = activityWindows(
      { from: "2027-01-01", to: "2027-01-03" },
      NOW
    )
    expect(previous?.from).toEqual(new Date("2026-12-29T00:00:00"))
  })

  test("l'heure du jour n'y change rien", () => {
    const range = { from: "2026-11-16" }
    expect(activityWindows(range, new Date("2026-11-22T00:00:01"))).toEqual(
      activityWindows(range, new Date("2026-11-22T23:59:59"))
    )
  })
})
