// @vitest-environment node
import { describe, expect, test } from "vitest"

import { accountsValidator } from "../dto/validator"

describe("validateBootstrapAdmin", () => {
  test("accepte un identifiant @dynasty8.us et normalise la casse", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      name: "Admin",
      email: "Admin@Dynasty8.us",
    })
    expect(result.success).toBe(true)
    expect(result.data?.email).toBe("admin@dynasty8.us")
  })

  test("refuse un autre domaine", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      name: "Admin",
      email: "admin@gmail.com",
    })
    expect(result.success).toBe(false)
  })

  test("refuse un mot de passe de moins de 12 caractères", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      name: "Admin",
      email: "admin@dynasty8.us",
      password: "court",
    })
    expect(result.success).toBe(false)
  })

  test("refuse un nom vide", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      name: "  ",
      email: "admin@dynasty8.us",
    })
    expect(result.success).toBe(false)
  })
})
