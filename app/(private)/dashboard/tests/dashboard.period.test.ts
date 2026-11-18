import { describe, expect, test } from "vitest"

import {
  DEFAULT_PRESET,
  formatPeriodRange,
  hasPeriod,
  matchPreset,
  NO_PERIOD,
  presetPeriod,
  resolvePeriod,
  sanitizePeriod,
  toPeriodParams,
} from "../services/dashboard.period"

// Mercredi 4 novembre 2026 (heure locale).
const WEDNESDAY = new Date(2026, 10, 4, 10)

describe("périodes prédéfinies", () => {
  test.each([
    ["today", "2026-11-04", "2026-11-04"],
    ["last7", "2026-10-29", "2026-11-04"],
    ["last30", "2026-10-06", "2026-11-04"],
    ["thisWeek", "2026-11-02", "2026-11-04"],
    ["thisMonth", "2026-11-01", "2026-11-04"],
    ["lastMonth", "2026-10-01", "2026-10-31"],
    ["thisYear", "2026-01-01", "2026-11-04"],
  ] as const)("%s : du %s au %s", (id, from, to) => {
    expect(presetPeriod(id, WEDNESDAY)).toEqual({ from, to })
  })

  test("la semaine commence le lundi, y compris un dimanche", () => {
    const sunday = new Date(2026, 10, 8, 23, 30)

    expect(presetPeriod("thisWeek", sunday)).toEqual({
      from: "2026-11-02",
      to: "2026-11-08",
    })
    expect(presetPeriod("thisWeek", new Date(2026, 10, 2))).toEqual({
      from: "2026-11-02",
      to: "2026-11-02",
    })
  })

  test("le mois dernier en janvier est décembre de l'année d'avant, et mars suit un février de 28 jours", () => {
    expect(presetPeriod("lastMonth", new Date(2027, 0, 15))).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
    })
    expect(presetPeriod("lastMonth", new Date(2026, 2, 10))).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    })
  })

  test("les 7 derniers jours passent d'un mois à l'autre", () => {
    expect(presetPeriod("last7", new Date(2026, 2, 3))).toEqual({
      from: "2026-02-25",
      to: "2026-03-03",
    })
  })

  test("une période prédéfinie est reconnue, une autre non", () => {
    expect(matchPreset(presetPeriod("lastMonth", WEDNESDAY), WEDNESDAY)).toBe(
      "lastMonth"
    )
    expect(
      matchPreset({ from: "2026-10-02", to: "2026-10-31" }, WEDNESDAY)
    ).toBeNull()
    expect(matchPreset(NO_PERIOD, WEDNESDAY)).toBeNull()
    expect(matchPreset({ from: "2026-11-01", to: null }, WEDNESDAY)).toBeNull()
  })

  test("le 1er du mois, « ce mois-ci » et « aujourd'hui » se confondent : la première de la liste l'emporte", () => {
    expect(
      matchPreset(
        presetPeriod("thisMonth", new Date(2026, 10, 1)),
        new Date(2026, 10, 1)
      )
    ).toBe("today")
  })
})

describe("période de l'URL", () => {
  test("des jours valides sont gardés, une borne seule aussi", () => {
    expect(sanitizePeriod("2026-10-01", "2026-10-31")).toEqual({
      from: "2026-10-01",
      to: "2026-10-31",
    })
    expect(sanitizePeriod("2026-10-01", null)).toEqual({
      from: "2026-10-01",
      to: null,
    })
    expect(sanitizePeriod(undefined, "2026-10-31")).toEqual({
      from: null,
      to: "2026-10-31",
    })
  })

  test("un jour qui n'existe pas ou un texte quelconque est ignoré", () => {
    expect(sanitizePeriod("2026-02-31", "2026-10-31")).toEqual({
      from: null,
      to: "2026-10-31",
    })
    expect(sanitizePeriod("hier", "2026-13-01")).toEqual(NO_PERIOD)
  })

  test("un début après la fin annule la période", () => {
    expect(sanitizePeriod("2026-11-10", "2026-11-01")).toEqual(NO_PERIOD)
    expect(sanitizePeriod("2026-11-01", "2026-11-01")).toEqual({
      from: "2026-11-01",
      to: "2026-11-01",
    })
  })

  test("hasPeriod : une borne suffit", () => {
    expect(hasPeriod(NO_PERIOD)).toBe(false)
    expect(hasPeriod({ from: null, to: "2026-10-31" })).toBe(true)
  })
})

describe("libellé d'une période", () => {
  const texts = { since: "Depuis le", until: "Jusqu'au" }

  test("deux jours, un seul jour, une borne seule", () => {
    expect(
      formatPeriodRange({ from: "2026-09-14", to: "2026-09-30" }, texts)
    ).toBe("14/09/2026 – 30/09/2026")
    expect(
      formatPeriodRange({ from: "2026-09-14", to: "2026-09-14" }, texts)
    ).toBe("14/09/2026")
    expect(formatPeriodRange({ from: "2026-09-14", to: null }, texts)).toBe(
      "Depuis le 14/09/2026"
    )
    expect(formatPeriodRange({ from: null, to: "2026-09-30" }, texts)).toBe(
      "Jusqu'au 30/09/2026"
    )
    expect(formatPeriodRange(NO_PERIOD, texts)).toBe("")
  })
})

describe("période par défaut et paramètres d'URL", () => {
  const NOTHING = { from: null, to: null, period: null }

  test("sans rien dans l'URL : la semaine en cours, du lundi à aujourd'hui, nommée sans horloge", () => {
    expect(DEFAULT_PRESET).toBe("thisWeek")
    expect(resolvePeriod(NOTHING, WEDNESDAY)).toEqual({
      period: { from: "2026-11-02", to: "2026-11-04" },
      preset: "thisWeek",
    })
  })

  test("`period=all` : toute la période, même avec des jours dans l'URL", () => {
    expect(resolvePeriod({ ...NOTHING, period: "all" }, WEDNESDAY)).toEqual({
      period: NO_PERIOD,
      preset: null,
    })
    expect(
      resolvePeriod(
        { from: "2026-10-01", to: "2026-10-31", period: "all" },
        WEDNESDAY
      )
    ).toEqual({ period: NO_PERIOD, preset: null })
  })

  test("des jours valides l'emportent sur le défaut, une borne seule aussi", () => {
    expect(
      resolvePeriod(
        { from: "2026-10-01", to: "2026-10-31", period: null },
        WEDNESDAY
      )
    ).toEqual({
      period: { from: "2026-10-01", to: "2026-10-31" },
      preset: null,
    })
    expect(
      resolvePeriod({ from: "2026-10-01", to: null, period: null }, WEDNESDAY)
    ).toEqual({ period: { from: "2026-10-01", to: null }, preset: null })
  })

  test("des jours invalides ou un début après la fin retombent sur le défaut", () => {
    for (const params of [
      { from: "2026-02-31", to: "abc", period: null },
      { from: "2026-11-10", to: "2026-11-01", period: null },
    ]) {
      expect(resolvePeriod(params, WEDNESDAY).preset).toBe("thisWeek")
    }
  })

  test("à écrire dans l'URL : tout → `period=all`, le défaut → rien, le reste → ses deux jours", () => {
    expect(toPeriodParams(NO_PERIOD, WEDNESDAY)).toEqual({
      from: null,
      to: null,
      period: "all",
    })
    expect(
      toPeriodParams(presetPeriod("thisWeek", WEDNESDAY), WEDNESDAY)
    ).toEqual(NOTHING)
    // Les 7 derniers jours ne sont plus le défaut : ils s'écrivent.
    expect(toPeriodParams(presetPeriod("last7", WEDNESDAY), WEDNESDAY)).toEqual(
      { from: "2026-10-29", to: "2026-11-04", period: null }
    )
    expect(
      toPeriodParams(presetPeriod("thisMonth", WEDNESDAY), WEDNESDAY)
    ).toEqual({ from: "2026-11-01", to: "2026-11-04", period: null })
  })

  test("le lundi, « Cette semaine » et « Aujourd'hui » se confondent : le défaut l'emporte, et choisir l'un ou l'autre efface l'URL", () => {
    const monday = new Date(2026, 10, 2, 10)

    expect(presetPeriod("thisWeek", monday)).toEqual(
      presetPeriod("today", monday)
    )
    expect(matchPreset(presetPeriod("today", monday), monday)).toBe("thisWeek")
    expect(toPeriodParams(presetPeriod("today", monday), monday)).toEqual(
      NOTHING
    )
    expect(toPeriodParams(presetPeriod("thisWeek", monday), monday)).toEqual(
      NOTHING
    )
  })
})
