// @vitest-environment node
import { describe, expect, test } from "vitest"

import { accountsValidator } from "../dto/validator"

const employee = {
  firstName: "Weston",
  lastName: "Dominic",
  gender: "male",
  phone: "555-0142",
  birthDate: "",
}
const valid = { email: "admin@dynasty8.us", employee }

describe("validateBootstrapAdmin", () => {
  test("accepte un email et normalise la casse", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      ...valid,
      email: "Admin@Dynasty8.us",
    })
    expect(result.success).toBe(true)
    expect(result.data?.email).toBe("admin@dynasty8.us")
  })

  test("email libre : aucun domaine imposé", () => {
    for (const email of ["admin@gmail.com", "a.b+c@sous.domaine.org"]) {
      const result = accountsValidator.validateBootstrapAdmin({
        ...valid,
        email,
      })
      expect(result.success).toBe(true)
      expect(result.data?.email).toBe(email)
    }
  })

  test("refuse un email mal formé, en français", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      ...valid,
      email: "admin",
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe("Adresse email invalide.")
  })

  test("refuse un mot de passe de moins de 8 caractères", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      ...valid,
      password: "1234567",
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe("8 caractères minimum.")
  })

  test("accepte 8 caractères, sans autre règle de composition", () => {
    for (const password of ["12345678", "aaaaaaaa", "        "]) {
      const result = accountsValidator.validateBootstrapAdmin({
        ...valid,
        password,
      })
      expect(result.success).toBe(true)
      expect(result.data?.password).toBe(password)
    }
  })

  test("la fiche employé est obligatoire", () => {
    const result = accountsValidator.validateBootstrapAdmin({
      email: "admin@dynasty8.us",
    })
    expect(result.success).toBe(false)
  })

  test("refuse une fiche sans prénom, sans nom ou sans téléphone", () => {
    for (const [field, message] of [
      ["firstName", "Saisissez votre prénom."],
      ["lastName", "Saisissez votre nom."],
      ["phone", "Saisissez votre numéro de téléphone."],
    ] as const) {
      const result = accountsValidator.validateBootstrapAdmin({
        ...valid,
        employee: { ...employee, [field]: "  " },
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(message)
    }
  })

  test("date de naissance et IBAN sont facultatifs ; l'IBAN absent devient vide", () => {
    const result = accountsValidator.validateBootstrapAdmin(valid)
    expect(result.success).toBe(true)
    expect(result.data?.employee).toMatchObject({ iban: "", birthDate: "" })
  })

  test("le genre est obligatoire : absent, nul, vide ou inconnu sont refusés", () => {
    for (const gender of [undefined, null, "", "autre"]) {
      const result = accountsValidator.validateBootstrapAdmin({
        ...valid,
        employee: { ...employee, gender },
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe("Choisissez un genre.")
    }
  })

  test("accepte les deux genres", () => {
    for (const gender of ["male", "female"]) {
      const result = accountsValidator.validateBootstrapAdmin({
        ...valid,
        employee: { ...employee, gender },
      })
      expect(result.success).toBe(true)
      expect(result.data?.employee.gender).toBe(gender)
    }
  })

  test("l'IBAN est libre (identifiant de jeu) : aucune règle de format, 34 caractères au plus", () => {
    const free = accountsValidator.validateBootstrapAdmin({
      ...valid,
      employee: { ...employee, iban: "  ASSADI " },
    })
    expect(free.data?.employee.iban).toBe("ASSADI")
    const tooLong = accountsValidator.validateBootstrapAdmin({
      ...valid,
      employee: { ...employee, iban: "A".repeat(35) },
    })
    expect(tooLong.success).toBe(false)
  })
})

describe("validateChangeEmail", () => {
  test("normalise la casse de la nouvelle adresse", () => {
    const result = accountsValidator.validateChangeEmail({
      newEmail: "Nouvelle@Dynasty8.us",
      currentPassword: "x",
    })
    expect(result.success).toBe(true)
    expect(result.data?.newEmail).toBe("nouvelle@dynasty8.us")
  })

  test("refuse une adresse mal formée, en français", () => {
    const result = accountsValidator.validateChangeEmail({
      newEmail: "nouvelle",
      currentPassword: "x",
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe("Adresse email invalide.")
  })

  test("exige le mot de passe actuel, sans le modifier", () => {
    const empty = accountsValidator.validateChangeEmail({
      newEmail: "a@b.fr",
      currentPassword: "",
    })
    expect(empty.success).toBe(false)
    expect(empty.error?.issues[0].message).toBe(
      "Saisissez votre mot de passe actuel."
    )

    const spaced = accountsValidator.validateChangeEmail({
      newEmail: "a@b.fr",
      currentPassword: " mot de passe ",
    })
    expect(spaced.data?.currentPassword).toBe(" mot de passe ")
  })
})

describe("validateDeleteMyAccount", () => {
  test("accepte un mot de passe, conservé tel quel", () => {
    const result = accountsValidator.validateDeleteMyAccount({
      currentPassword: " mot de passe ",
    })
    expect(result.success).toBe(true)
    expect(result.data?.currentPassword).toBe(" mot de passe ")
  })

  test("exige le mot de passe actuel, en français", () => {
    const result = accountsValidator.validateDeleteMyAccount({
      currentPassword: "",
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Saisissez votre mot de passe actuel."
    )
  })
})

describe("validateChangeMyPassword", () => {
  test("accepte un nouveau mot de passe seul : aucun mot de passe actuel requis", () => {
    const result = accountsValidator.validateChangeMyPassword({
      newPassword: "nouveau-mot-de-passe",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ newPassword: "nouveau-mot-de-passe" })
  })

  test("un mot de passe actuel envoyé quand même est écarté", () => {
    const result = accountsValidator.validateChangeMyPassword({
      newPassword: "nouveau-mot-de-passe",
      currentPassword: "ancien",
    })
    expect(result.success).toBe(true)
    expect(result.data).not.toHaveProperty("currentPassword")
  })

  test("refuse un mot de passe de moins de 8 caractères, en français", () => {
    const result = accountsValidator.validateChangeMyPassword({
      newPassword: "1234567",
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe("8 caractères minimum.")
  })

  test("refuse l'absence de nouveau mot de passe", () => {
    expect(accountsValidator.validateChangeMyPassword({}).success).toBe(false)
  })

  test("accepte 8 caractères, sans autre règle de composition ni nettoyage", () => {
    for (const newPassword of ["12345678", "aaaaaaaa", "  espaces  "]) {
      const result = accountsValidator.validateChangeMyPassword({ newPassword })
      expect(result.success).toBe(true)
      expect(result.data?.newPassword).toBe(newPassword)
    }
  })
})
