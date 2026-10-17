// @vitest-environment node
import { describe, expect, test } from "vitest"

import { employeesValidator } from "../dto/validator"

const valid = {
  firstName: "Weston",
  lastName: "Dominic",
  birthDate: "1994-04-12",
  phone: "555-0142",
}

describe("validateUpdateMyProfile", () => {
  test("accepte une fiche complète et retire les espaces autour du texte", () => {
    const result = employeesValidator.validateUpdateMyProfile({
      ...valid,
      firstName: "  Weston ",
      phone: " 555-0142 ",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual(valid)
  })

  test("prénom, nom et téléphone sont obligatoires", () => {
    for (const [field, message] of [
      ["firstName", "Saisissez votre prénom."],
      ["lastName", "Saisissez votre nom."],
      ["phone", "Saisissez votre numéro de téléphone."],
    ] as const) {
      const result = employeesValidator.validateUpdateMyProfile({
        ...valid,
        [field]: "  ",
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(message)
    }
  })

  test("la date de naissance est facultative", () => {
    const result = employeesValidator.validateUpdateMyProfile({
      ...valid,
      birthDate: "",
    })
    expect(result.success).toBe(true)
  })

  test("refuse une date mal formée, inexistante ou dans le futur", () => {
    for (const birthDate of ["12/04/1994", "1994-13-40", "2999-01-01"]) {
      const result = employeesValidator.validateUpdateMyProfile({
        ...valid,
        birthDate,
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(
        "Date de naissance invalide."
      )
    }
  })

  test("refuse un téléphone avec des lettres ou trop long", () => {
    const letters = employeesValidator.validateUpdateMyProfile({
      ...valid,
      phone: "abc-0142",
    })
    expect(letters.error?.issues[0].message).toBe(
      "Numéro de téléphone invalide."
    )

    const long = employeesValidator.validateUpdateMyProfile({
      ...valid,
      phone: "1".repeat(21),
    })
    expect(long.error?.issues[0].message).toBe("Numéro de téléphone trop long.")
  })
})
