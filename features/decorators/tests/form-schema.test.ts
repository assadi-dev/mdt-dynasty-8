// @vitest-environment node
import { describe, expect, test } from "vitest"

import { PHONE_SUFFIX_MAX_LENGTH } from "@/lib/phone"

import { decoratorFormSchema } from "../dto/schema"

const messageOf = (value: unknown, field: string) =>
  decoratorFormSchema
    .safeParse(value)
    .error?.issues.find((issue) => issue.path[0] === field)?.message

const valid = {
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "2901",
  email: "rosedebellombr@mail.fb",
  experience: "Amateur",
  averageCreationTime: "Quelques heures / Jours",
  decorationType: "Tout style",
}

describe("decoratorFormSchema", () => {
  test("accepte une fiche complète : le téléphone n'est que ce qui suit « 555- »", () => {
    const result = decoratorFormSchema.safeParse(valid)
    expect(result.success).toBe(true)
    expect(result.data).toEqual(valid)
  })

  test("seuls le prénom et le nom sont obligatoires", () => {
    const result = decoratorFormSchema.safeParse({
      firstName: "Romy",
      lastName: "Lyons",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      firstName: "Romy",
      lastName: "Lyons",
      phone: "",
      email: "",
      experience: "",
      averageCreationTime: "",
      decorationType: "",
    })
  })

  test("le nom et le prénom vides sont refusés, avec leur message", () => {
    expect(messageOf({ ...valid, lastName: " " }, "lastName")).toBe(
      "Saisissez le nom."
    )
    expect(messageOf({ ...valid, firstName: "" }, "firstName")).toBe(
      "Saisissez le prénom."
    )
  })

  test("pas de photo dans le formulaire : elle a sa propre étape et sa propre route", () => {
    const result = decoratorFormSchema.safeParse({ ...valid, photoId: "media" })
    expect(result.success).toBe(true)
    expect(result.data).not.toHaveProperty("photoId")
  })

  test("le téléphone est facultatif et ne contient que des chiffres", () => {
    expect(decoratorFormSchema.safeParse({ ...valid, phone: "" }).success).toBe(
      true
    )
    expect(messageOf({ ...valid, phone: "29-01" }, "phone")).toBe(
      "Le numéro ne contient que des chiffres."
    )
    expect(messageOf({ ...valid, phone: "abc" }, "phone")).toBe(
      "Le numéro ne contient que des chiffres."
    )
  })

  test("le numéro entier, préfixe compris, tient dans la limite de l'API", () => {
    const longest = "1".repeat(PHONE_SUFFIX_MAX_LENGTH)
    expect(
      decoratorFormSchema.safeParse({ ...valid, phone: longest }).success
    ).toBe(true)
    expect(messageOf({ ...valid, phone: `${longest}1` }, "phone")).toBe(
      "Numéro de téléphone trop long."
    )
  })

  test("l'email est facultatif, en minuscules, et refusé s'il est mal formé", () => {
    expect(
      decoratorFormSchema.parse({ ...valid, email: " Rose@Mail.FB " }).email
    ).toBe("rose@mail.fb")
    expect(decoratorFormSchema.safeParse({ ...valid, email: "" }).success).toBe(
      true
    )
    expect(messageOf({ ...valid, email: "pas-un-email" }, "email")).toBe(
      "Adresse email invalide."
    )
  })

  test("les textes libres ont une longueur maximale", () => {
    expect(
      messageOf({ ...valid, experience: "x".repeat(61) }, "experience")
    ).toBe("Trop long (60 caractères au plus).")
    expect(
      messageOf({ ...valid, decorationType: "x".repeat(501) }, "decorationType")
    ).toBe("Trop long (500 caractères au plus).")
  })
})
