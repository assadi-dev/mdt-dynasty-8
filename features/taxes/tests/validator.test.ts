// @vitest-environment node
import { describe, expect, test } from "vitest"

import { taxesValidator } from "../dto/validator"

describe("validateCreate", () => {
  test("accepte un nom et un taux entier, et retire les espaces autour du nom", () => {
    const result = taxesValidator.validateCreate({
      name: "  Taxe de vente ",
      value: 7,
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ name: "Taxe de vente", value: 7 })
  })

  test("la description est facultative : absente, nulle ou rognée", () => {
    expect(
      taxesValidator.validateCreate({ name: "Taxe", value: 1 }).data
    ).toEqual({ name: "Taxe", value: 1 })
    expect(
      taxesValidator.validateCreate({
        name: "Taxe",
        value: 1,
        description: null,
      }).data
    ).toEqual({ name: "Taxe", value: 1, description: null })
    expect(
      taxesValidator.validateCreate({
        name: "Taxe",
        value: 1,
        description: "  Sur les ventes ",
      }).data?.description
    ).toBe("Sur les ventes")
  })

  test("refuse une description trop longue, ou qui n'est pas du texte", () => {
    const create = (description: unknown) =>
      taxesValidator.validateCreate({ name: "Taxe", value: 1, description })
    expect(create("a".repeat(255)).success).toBe(true)
    expect(create("a".repeat(256)).success).toBe(false)
    expect(create(12).success).toBe(false)
  })

  test("accepte les bornes : 0 et 100", () => {
    for (const value of [0, 1, 7, 99, 100]) {
      const result = taxesValidator.validateCreate({ name: "Taxe", value })
      expect(result.success).toBe(true)
      expect(result.data?.value).toBe(value)
    }
  })

  test("le nom est obligatoire", () => {
    for (const name of ["", "   ", undefined]) {
      expect(taxesValidator.validateCreate({ name, value: 1 }).success).toBe(
        false
      )
    }
    expect(
      taxesValidator.validateCreate({ name: " ", value: 1 }).error?.issues[0]
        .message
    ).toBe("Saisissez le nom de la taxe.")
  })

  test("refuse un nom trop long", () => {
    expect(
      taxesValidator.validateCreate({ name: "a".repeat(61), value: 1 }).success
    ).toBe(false)
    expect(
      taxesValidator.validateCreate({ name: "a".repeat(60), value: 1 }).success
    ).toBe(true)
  })

  test("le taux est obligatoire : un nombre entier, positif ou nul, de 100 au plus", () => {
    for (const value of [
      undefined,
      null,
      "7",
      "",
      NaN,
      Infinity,
      -Infinity,
      7.5,
      0.07,
      -1,
      -7,
      101,
    ]) {
      expect(
        taxesValidator.validateCreate({ name: "Taxe", value }).success
      ).toBe(false)
    }
  })

  test("les messages du taux disent ce qui ne va pas", () => {
    const message = (value: unknown) =>
      taxesValidator.validateCreate({ name: "Taxe", value }).error?.issues[0]
        .message
    expect(message(undefined)).toBe("Saisissez un taux.")
    expect(message(7.5)).toBe("Saisissez un taux entier (7 pour 7 %).")
    expect(message(-5)).toBe("Le taux ne peut pas être négatif.")
    expect(message(150)).toBe("Le taux ne dépasse pas 100.")
  })
})

describe("validateUpdate", () => {
  test("accepte un seul champ : les autres restent absents (pas de valeur par défaut)", () => {
    expect(taxesValidator.validateUpdate({ value: 15 }).data).toEqual({
      value: 15,
    })
    expect(
      taxesValidator.validateUpdate({ name: " Taxe de luxe " }).data
    ).toEqual({ name: "Taxe de luxe" })
    expect(
      taxesValidator.validateUpdate({ description: " Sur le luxe " }).data
    ).toEqual({ description: "Sur le luxe" })
  })

  test("accepte un taux à zéro et une description effacée : ce sont des modifications", () => {
    expect(taxesValidator.validateUpdate({ value: 0 }).data).toEqual({
      value: 0,
    })
    const cleared = taxesValidator.validateUpdate({ description: null })
    expect(cleared.success).toBe(true)
    expect(cleared.data).toEqual({ description: null })
  })

  test("refuse une modification vide", () => {
    const result = taxesValidator.validateUpdate({})
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Aucune modification à enregistrer."
    )
  })

  test("refuse un nom vide, un taux invalide ou une description trop longue", () => {
    for (const change of [
      { name: " " },
      { value: "1" },
      { value: 7.5 },
      { value: -1 },
      { value: 101 },
      { description: "a".repeat(256) },
    ]) {
      expect(taxesValidator.validateUpdate(change).success).toBe(false)
    }
  })
})

describe("validateList", () => {
  test("sans paramètre : défauts de pagination et de tri", () => {
    expect(taxesValidator.validateList({}).data).toEqual({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
  })

  test("lit les nombres écrits en texte (query string) et le tri par taux", () => {
    expect(
      taxesValidator.validateList({
        page: "2",
        pageSize: "10",
        orderBy: "value",
        orderDirection: "asc",
      }).data
    ).toMatchObject({ page: 2, pageSize: 10, orderBy: "value" })
  })

  test("refuse une colonne de tri inconnue ou une taille de page excessive", () => {
    for (const query of [{ orderBy: "description" }, { pageSize: "1000" }]) {
      expect(taxesValidator.validateList(query).success).toBe(false)
    }
  })
})

describe("validateDeleteMany", () => {
  test("retire les doublons", () => {
    expect(
      taxesValidator.validateDeleteMany({ ids: ["a", "b", "a"] }).data
    ).toEqual({ ids: ["a", "b"] })
  })

  test("refuse une sélection vide ou de plus de 100 identifiants", () => {
    expect(taxesValidator.validateDeleteMany({ ids: [] }).success).toBe(false)
    expect(
      taxesValidator.validateDeleteMany({
        ids: Array.from({ length: 101 }, (_, index) => `id-${index}`),
      }).success
    ).toBe(false)
  })
})

describe("validateId", () => {
  test("refuse un identifiant vide", () => {
    expect(taxesValidator.validateId(" ").success).toBe(false)
    expect(taxesValidator.validateId("tax-id").data).toBe("tax-id")
  })
})
