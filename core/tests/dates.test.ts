import { afterEach, describe, expect, test, vi } from "vitest"

import { CREATED_AT_MIN, createdAtSchema, creationDates } from "../dates"

afterEach(() => vi.useRealTimers())

describe("createdAtSchema", () => {
  test("accepte une date ISO 8601, avec Z ou un décalage, et la rend telle quelle (texte)", () => {
    for (const value of [
      "2024-11-09T09:17:54.000Z",
      "2024-11-09T09:17:54Z",
      "2024-11-09T10:17:54+01:00",
    ]) {
      expect(createdAtSchema.safeParse(value)).toEqual({
        success: true,
        data: value,
      })
    }
  })

  test("refuse ce qui n'est pas une date ISO", () => {
    for (const value of [
      "",
      "pas une date",
      "2024-11-09",
      "2024-11-09 09:17:54",
      1731143874000,
      null,
    ]) {
      expect(createdAtSchema.safeParse(value).success).toBe(false)
    }
  })

  test("refuse une date avant le plancher", () => {
    expect(CREATED_AT_MIN.getUTCFullYear()).toBe(2000)
    const result = createdAtSchema.safeParse("1999-12-31T23:59:59.000Z")
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe(
      "Date de création trop ancienne."
    )
    expect(createdAtSchema.safeParse("2000-01-01T00:00:00.000Z").success).toBe(
      true
    )
  })

  test("refuse une date dans le futur, à quelques minutes d'horloge près", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-11-19T12:00:00.000Z"))
    expect(createdAtSchema.safeParse("2026-11-19T12:04:00.000Z").success).toBe(
      true
    )
    const result = createdAtSchema.safeParse("2026-11-19T12:06:00.000Z")
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe(
      "La date de création ne peut pas être dans le futur."
    )
  })
})

describe("creationDates", () => {
  test("date la création et la dernière modification de la ligne reprise", () => {
    const date = new Date("2024-11-09T09:17:54.000Z")
    expect(creationDates("2024-11-09T09:17:54.000Z")).toEqual({
      createdAt: date,
      updatedAt: date,
    })
  })

  test("sans date, ne pose rien : la base date la ligne elle-même", () => {
    expect(creationDates(undefined)).toEqual({})
    expect(Object.keys(creationDates(undefined))).toHaveLength(0)
  })
})
