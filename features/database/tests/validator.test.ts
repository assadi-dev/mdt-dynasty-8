import { describe, expect, test } from "vitest"

import { databaseValidator } from "../dto/validator"

describe("databaseValidator.validateClear", () => {
  test("accepte une confirmation, nettoyée de ses espaces", () => {
    const result = databaseValidator.validateClear({ confirm: "  dynasty_db " })
    expect(result.success && result.data).toEqual({ confirm: "dynasty_db" })
  })

  test.each([
    ["sans corps", undefined],
    ["sans confirmation", {}],
    ["une confirmation vide", { confirm: "   " }],
    ["une confirmation qui n'est pas un texte", { confirm: true }],
  ])("refuse %s", (_label, body) => {
    expect(databaseValidator.validateClear(body).success).toBe(false)
  })
})
