// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  changeEmailFormSchema,
  changePasswordSchema,
  personalInfoSchema,
} from "../types/profile"

const password = {
  newPassword: "nouveau-mot-de-passe",
  confirmPassword: "nouveau-mot-de-passe",
}

function firstIssue(result: {
  success: boolean
  error?: { issues: { message: string }[] }
}) {
  return result.error?.issues[0].message
}

describe("changePasswordSchema", () => {
  test("accepte 8 caractères sans aucune règle de composition", () => {
    const result = changePasswordSchema.safeParse({
      ...password,
      newPassword: "aaaaaaaa",
      confirmPassword: "aaaaaaaa",
    })
    expect(result.success).toBe(true)
  })

  test("refuse 7 caractères", () => {
    const result = changePasswordSchema.safeParse({
      ...password,
      newPassword: "Aa1!xyz",
      confirmPassword: "Aa1!xyz",
    })
    expect(firstIssue(result)).toBe("8 caractères minimum.")
  })

  test("n'exige aucun mot de passe actuel : le nouveau et sa confirmation suffisent", () => {
    const result = changePasswordSchema.safeParse(password)
    expect(result.success).toBe(true)
    expect(result.data).toEqual(password)
  })

  test("un mot de passe actuel envoyé quand même est ignoré, jamais transmis", () => {
    const result = changePasswordSchema.safeParse({
      ...password,
      currentPassword: "ancien-mot-de-passe",
    })
    expect(result.success).toBe(true)
    expect(result.data).not.toHaveProperty("currentPassword")
  })

  test("exige la confirmation", () => {
    expect(
      firstIssue(
        changePasswordSchema.safeParse({ ...password, confirmPassword: "" })
      )
    ).toBe("Confirmez le nouveau mot de passe.")
  })

  test("refuse une confirmation différente", () => {
    const result = changePasswordSchema.safeParse({
      ...password,
      confirmPassword: "autre-mot-de-passe",
    })
    expect(firstIssue(result)).toBe("Les mots de passe ne correspondent pas.")
    expect(result.error?.issues[0].path).toEqual(["confirmPassword"])
  })

  test("ne compare plus le nouveau mot de passe à l'actuel (qu'on ne connaît plus)", () => {
    const result = changePasswordSchema.safeParse({
      ...password,
      currentPassword: password.newPassword,
    })
    expect(result.success).toBe(true)
  })

  test("la saisie n'est jamais nettoyée : les espaces comptent", () => {
    const result = changePasswordSchema.safeParse({
      ...password,
      newPassword: "  espaces  ",
      confirmPassword: "  espaces  ",
    })
    expect(result.data?.newPassword).toBe("  espaces  ")
  })
})

describe("changeEmailFormSchema", () => {
  test("nettoie les espaces et force les minuscules", () => {
    const result = changeEmailFormSchema.safeParse({
      newEmail: "  Nouvelle@Dynasty8.US ",
      currentPassword: "secret",
    })
    expect(result.data).toEqual({
      newEmail: "nouvelle@dynasty8.us",
      currentPassword: "secret",
    })
  })

  test("messages en français : vide, mal formée, mot de passe manquant", () => {
    expect(
      firstIssue(
        changeEmailFormSchema.safeParse({
          newEmail: "  ",
          currentPassword: "x",
        })
      )
    ).toBe("Saisissez la nouvelle adresse e-mail.")
    expect(
      firstIssue(
        changeEmailFormSchema.safeParse({
          newEmail: "nope",
          currentPassword: "x",
        })
      )
    ).toBe("Adresse email invalide.")
    expect(
      firstIssue(
        changeEmailFormSchema.safeParse({
          newEmail: "a@b.fr",
          currentPassword: "",
        })
      )
    ).toBe("Saisissez votre mot de passe actuel.")
  })
})

describe("personalInfoSchema", () => {
  test("est le DTO de la feature : une seule source de vérité", () => {
    const result = personalInfoSchema.safeParse({
      firstName: "Weston",
      lastName: "Dominic",
      birthDate: "",
      phone: "555-0142",
    })
    expect(result.success).toBe(true)
  })
})
