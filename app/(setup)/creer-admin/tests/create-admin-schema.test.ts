import { describe, expect, test } from "vitest"

import {
  createAdminAccountSchema,
  createAdminSchema,
} from "../types/create-admin"

const account = {
  email: "jean.dupont@dynasty8.us",
  password: "un-mot-de-passe-long",
  confirmPassword: "un-mot-de-passe-long",
}

const employee = {
  firstName: "Jean",
  lastName: "Dupont",
  gender: "male" as const,
  phone: "555-0142",
  birthDate: "",
  iban: "",
}

const valid = { ...account, ...employee }

function firstMessage(
  schema: typeof createAdminSchema | typeof createAdminAccountSchema,
  input: Record<string, unknown>
) {
  const result = schema.safeParse(input)
  return result.success ? null : result.error.issues[0].message
}

describe("createAdminAccountSchema (étape 1)", () => {
  test("accepte le compte seul : la fiche n'est pas encore saisie", () => {
    expect(createAdminAccountSchema.safeParse(account).success).toBe(true)
  })

  test("normalise l'email : espaces retirés, minuscules", () => {
    const result = createAdminAccountSchema.safeParse({
      ...account,
      email: "  Jean.Dupont@Dynasty8.us ",
    })
    expect(result.success && result.data.email).toBe("jean.dupont@dynasty8.us")
  })

  test("refuse un email vide ou mal formé, en français", () => {
    expect(
      firstMessage(createAdminAccountSchema, { ...account, email: "" })
    ).toBe("Saisissez l'email de l'Admin.")
    expect(
      firstMessage(createAdminAccountSchema, {
        ...account,
        email: "jean.dupont",
      })
    ).toBe("Adresse email invalide.")
  })

  test("email libre : aucun domaine imposé", () => {
    for (const email of [
      "jean@gmail.com",
      "admin@exemple.fr",
      "a.b+c@sous.domaine.org",
    ]) {
      const result = createAdminAccountSchema.safeParse({ ...account, email })
      expect(result.success && result.data.email).toBe(email)
    }
  })

  test("exige 8 caractères au moins", () => {
    expect(
      firstMessage(createAdminAccountSchema, {
        ...account,
        password: "1234567",
        confirmPassword: "1234567",
      })
    ).toBe("8 caractères minimum.")
    expect(
      createAdminAccountSchema.safeParse({
        ...account,
        password: "12345678",
        confirmPassword: "12345678",
      }).success
    ).toBe(true)
  })

  test("saisie libre : aucune règle de composition, espaces conservés", () => {
    for (const password of [
      "aaaaaaaa",
      "12345678",
      "        ",
      " mot de passe ",
    ]) {
      const result = createAdminAccountSchema.safeParse({
        ...account,
        password,
        confirmPassword: password,
      })
      expect(result.success && result.data.password).toBe(password)
    }
  })

  test("exige la confirmation, puis sa concordance", () => {
    expect(
      firstMessage(createAdminAccountSchema, {
        ...account,
        confirmPassword: "",
      })
    ).toBe("Confirmez le mot de passe.")
    const result = createAdminAccountSchema.safeParse({
      ...account,
      confirmPassword: "un-autre-mot-de-passe",
    })
    expect(!result.success && result.error.issues[0]).toMatchObject({
      path: ["confirmPassword"],
      message: "Les mots de passe ne correspondent pas.",
    })
  })
})

describe("createAdminSchema (envoi, étape 2)", () => {
  test("accepte un formulaire complet, date de naissance et IBAN facultatifs", () => {
    expect(createAdminSchema.safeParse(valid).success).toBe(true)
    expect(
      createAdminSchema.safeParse({
        ...valid,
        gender: "female",
        birthDate: "1994-04-12",
        iban: "ASSADI",
      }).success
    ).toBe(true)
  })

  test("exige aussi le compte : un mot de passe trop court est refusé à l'envoi", () => {
    expect(
      firstMessage(createAdminSchema, {
        ...valid,
        password: "123",
        confirmPassword: "123",
      })
    ).toBe("8 caractères minimum.")
  })

  test("exige prénom, nom et téléphone, avec les messages de « Mon profil »", () => {
    expect(firstMessage(createAdminSchema, { ...valid, firstName: "  " })).toBe(
      "Saisissez votre prénom."
    )
    expect(firstMessage(createAdminSchema, { ...valid, lastName: "" })).toBe(
      "Saisissez votre nom."
    )
    expect(firstMessage(createAdminSchema, { ...valid, phone: "" })).toBe(
      "Saisissez votre numéro de téléphone."
    )
  })

  test("refuse un téléphone invalide et une date de naissance invalide ou future", () => {
    expect(firstMessage(createAdminSchema, { ...valid, phone: "abc" })).toBe(
      "Numéro de téléphone invalide."
    )
    expect(
      firstMessage(createAdminSchema, { ...valid, birthDate: "2999-01-01" })
    ).toBe("Date de naissance invalide.")
  })

  test("le genre est obligatoire : absent, nul, vide ou inconnu sont refusés", () => {
    for (const gender of [undefined, null, "", "autre"]) {
      expect(firstMessage(createAdminSchema, { ...valid, gender })).toBe(
        "Choisissez un genre."
      )
    }
  })

  test("accepte les deux genres", () => {
    for (const gender of ["male", "female"]) {
      expect(createAdminSchema.safeParse({ ...valid, gender }).success).toBe(
        true
      )
    }
  })

  test("l'étape 1 n'exige pas le genre : il n'est demandé qu'à l'étape 2", () => {
    expect(createAdminAccountSchema.safeParse(account).success).toBe(true)
  })

  test("l'IBAN est libre (identifiant de jeu) : espaces retirés autour, 34 caractères au plus", () => {
    const result = createAdminSchema.safeParse({ ...valid, iban: "  ASSADI " })
    expect(result.success && result.data.iban).toBe("ASSADI")
    expect(
      firstMessage(createAdminSchema, { ...valid, iban: "A".repeat(35) })
    ).toBe("IBAN trop long (34 caractères au plus).")
  })
})
