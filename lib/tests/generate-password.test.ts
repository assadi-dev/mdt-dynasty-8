import { describe, expect, test } from "vitest"

import { generatePassword } from "../generate-password"
import { MIN_PASSWORD_LENGTH } from "../password-policy"

describe("generatePassword", () => {
  test("12 caractères par défaut, au-dessus du minimum de la politique", () => {
    const password = generatePassword()
    expect(password).toHaveLength(12)
    expect(password.length).toBeGreaterThanOrEqual(MIN_PASSWORD_LENGTH)
  })

  test("respecte la longueur demandée", () => {
    expect(generatePassword(20)).toHaveLength(20)
  })

  test("aucun caractère ambigu (0, O, 1, l, I)", () => {
    const sample = Array.from({ length: 200 }, () => generatePassword()).join(
      ""
    )
    expect(sample).not.toMatch(/[0O1lI]/)
    expect(sample).toMatch(/^[a-zA-Z2-9!#\-@]+$/)
  })

  test("deux tirages diffèrent", () => {
    expect(generatePassword()).not.toBe(generatePassword())
  })
})
