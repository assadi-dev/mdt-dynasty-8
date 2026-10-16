import { describe, expect, test } from "vitest"

import { createAdminSchema } from "../types/create-admin"

const valid = {
  name: "Jean Dupont",
  email: "jean.dupont@dynasty8.us",
  password: "un-mot-de-passe-long",
  confirmPassword: "un-mot-de-passe-long",
}

function firstMessage(input: Record<string, unknown>) {
  const result = createAdminSchema.safeParse(input)
  return result.success ? null : result.error.issues[0].message
}

describe("createAdminSchema", () => {
  test("accepte un formulaire complet", () => {
    expect(createAdminSchema.safeParse(valid).success).toBe(true)
  })

  test("normalise l'email : espaces retirés, minuscules", () => {
    const result = createAdminSchema.safeParse({
      ...valid,
      email: "  Jean.Dupont@Dynasty8.us ",
    })
    expect(result.success && result.data.email).toBe("jean.dupont@dynasty8.us")
  })

  test("refuse un nom vide", () => {
    expect(firstMessage({ ...valid, name: "  " })).toBe(
      "Saisissez le nom de l'Admin."
    )
  })

  test("refuse un email vide ou mal formé, en français", () => {
    expect(firstMessage({ ...valid, email: "" })).toBe(
      "Saisissez l'email de l'Admin."
    )
    expect(firstMessage({ ...valid, email: "jean.dupont" })).toBe(
      "Adresse email invalide."
    )
  })

  test("email libre : aucun domaine imposé", () => {
    for (const email of [
      "jean@gmail.com",
      "admin@exemple.fr",
      "a.b+c@sous.domaine.org",
    ]) {
      const result = createAdminSchema.safeParse({ ...valid, email })
      expect(result.success && result.data.email).toBe(email)
    }
  })

  test("exige 8 caractères au moins", () => {
    expect(
      firstMessage({
        ...valid,
        password: "1234567",
        confirmPassword: "1234567",
      })
    ).toBe("8 caractères minimum.")
    const exactly8 = {
      ...valid,
      password: "12345678",
      confirmPassword: "12345678",
    }
    expect(createAdminSchema.safeParse(exactly8).success).toBe(true)
  })

  test("saisie libre : aucune règle de composition, espaces conservés", () => {
    for (const password of [
      "aaaaaaaa",
      "12345678",
      "        ",
      " mot de passe ",
    ]) {
      const result = createAdminSchema.safeParse({
        ...valid,
        password,
        confirmPassword: password,
      })
      expect(result.success && result.data.password).toBe(password)
    }
  })

  test("exige la confirmation, puis sa concordance", () => {
    expect(firstMessage({ ...valid, confirmPassword: "" })).toBe(
      "Confirmez le mot de passe."
    )
    const result = createAdminSchema.safeParse({
      ...valid,
      confirmPassword: "un-autre-mot-de-passe",
    })
    expect(!result.success && result.error.issues[0]).toMatchObject({
      path: ["confirmPassword"],
      message: "Les mots de passe ne correspondent pas.",
    })
  })
})
