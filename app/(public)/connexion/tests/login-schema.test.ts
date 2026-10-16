import { describe, expect, test } from "vitest"

import { loginSchema } from "../types/login"

const valid = {
  email: "jean.dupont@dynasty8.us",
  password: "x",
  rememberMe: false,
}

describe("loginSchema", () => {
  test("accepte des identifiants complets", () => {
    expect(loginSchema.safeParse(valid).success).toBe(true)
  })

  test("retire les espaces autour de l'email", () => {
    const result = loginSchema.safeParse({
      ...valid,
      email: "  jean.dupont@dynasty8.us ",
    })
    expect(result.success && result.data.email).toBe("jean.dupont@dynasty8.us")
  })

  test("refuse un email vide avec un message dédié", () => {
    const result = loginSchema.safeParse({ ...valid, email: "   " })
    expect(!result.success && result.error.issues[0].message).toBe(
      "Saisissez votre email."
    )
  })

  test("refuse un email mal formé", () => {
    expect(
      loginSchema.safeParse({ ...valid, email: "jean.dupont" }).success
    ).toBe(false)
  })

  test("refuse un mot de passe vide", () => {
    const result = loginSchema.safeParse({ ...valid, password: "" })
    expect(!result.success && result.error.issues[0].message).toBe(
      "Saisissez votre mot de passe."
    )
  })

  test("normalise l'email : espaces retirés, minuscules", () => {
    const result = loginSchema.safeParse({
      ...valid,
      email: "  Jean.Dupont@Dynasty8.US ",
    })
    expect(result.success && result.data.email).toBe("jean.dupont@dynasty8.us")
  })

  test("n'impose aucun domaine à la connexion", () => {
    expect(
      loginSchema.safeParse({ ...valid, email: "admin@gmail.com" }).success
    ).toBe(true)
  })

  test("n'impose pas la longueur minimale à la connexion", () => {
    expect(loginSchema.safeParse({ ...valid, password: "court" }).success).toBe(
      true
    )
  })
})
