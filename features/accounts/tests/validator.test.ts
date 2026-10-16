// @vitest-environment node
import { describe, expect, test } from "vitest"

import { accountsValidator } from "../dto/validator"

describe("validateBootstrapAdmin", () => {
  test("accepte un email et normalise la casse", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      name: "Admin",
      email: "Admin@Dynasty8.us",
    })
    expect(result.success).toBe(true)
    expect(result.data?.email).toBe("admin@dynasty8.us")
  })

  test("email libre : aucun domaine imposé", () => {
    for (const email of ["admin@gmail.com", "a.b+c@sous.domaine.org"]) {
      const result = accountsValidator.validateBootstrapAdmin({
        name: "Admin",
        email,
      })
      expect(result.success).toBe(true)
      expect(result.data?.email).toBe(email)
    }
  })

  test("refuse un email mal formé, en français", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      name: "Admin",
      email: "admin",
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe("Adresse email invalide.")
  })

  test("refuse un mot de passe de moins de 8 caractères", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      name: "Admin",
      email: "admin@dynasty8.us",
      password: "1234567",
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe("8 caractères minimum.")
  })

  test("accepte 8 caractères, sans autre règle de composition", () => {
    for (const password of ["12345678", "aaaaaaaa", "        "]) {
      const result = accountsValidator.validateBootstrapAdmin({
        name: "Admin",
        email: "admin@dynasty8.us",
        password,
      })
      expect(result.success).toBe(true)
      expect(result.data?.password).toBe(password)
    }
  })

  test("refuse un nom vide", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      name: "  ",
      email: "admin@dynasty8.us",
    })
    expect(result.success).toBe(false)
  })
})
