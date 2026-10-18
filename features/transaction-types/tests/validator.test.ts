// @vitest-environment node
import { describe, expect, test } from "vitest"

import { transactionTypesValidator } from "../dto/validator"

describe("validateCreate", () => {
  test("accepte un nom et une valeur, et retire les espaces autour du nom", () => {
    const result = transactionTypesValidator.validateCreate({
      name: "  Location LS ",
      value: 0.25,
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ name: "Location LS", value: 0.25 })
  })

  test("accepte une valeur décimale négative (-0.80), entière ou nulle", () => {
    for (const value of [-0.8, -1, 0, 12, 1.5, 0.125]) {
      const result = transactionTypesValidator.validateCreate({
        name: "Ventes LS",
        value,
      })
      expect(result.success).toBe(true)
      expect(result.data?.value).toBe(value)
    }
  })

  test("le nom est obligatoire", () => {
    for (const name of ["", "   ", undefined]) {
      expect(
        transactionTypesValidator.validateCreate({ name, value: 1 }).success
      ).toBe(false)
    }
    expect(
      transactionTypesValidator.validateCreate({ name: " ", value: 1 }).error
        ?.issues[0].message
    ).toBe("Saisissez le nom du type.")
  })

  test("refuse un nom trop long", () => {
    expect(
      transactionTypesValidator.validateCreate({
        name: "a".repeat(61),
        value: 1,
      }).success
    ).toBe(false)
    expect(
      transactionTypesValidator.validateCreate({
        name: "a".repeat(60),
        value: 1,
      }).success
    ).toBe(true)
  })

  test("la valeur est obligatoire et doit être un nombre fini", () => {
    for (const value of [
      undefined,
      null,
      "0.5",
      "",
      NaN,
      Infinity,
      -Infinity,
    ]) {
      const result = transactionTypesValidator.validateCreate({
        name: "Ventes LS",
        value,
      })
      expect(result.success).toBe(false)
    }
    expect(
      transactionTypesValidator.validateCreate({ name: "Ventes LS" }).error
        ?.issues[0].message
    ).toBe("Saisissez une valeur numérique.")
  })
})

describe("validateUpdate", () => {
  test("accepte un seul champ : l'autre reste absent (pas de valeur par défaut)", () => {
    expect(
      transactionTypesValidator.validateUpdate({ value: -0.8 }).data
    ).toEqual({ value: -0.8 })
    expect(
      transactionTypesValidator.validateUpdate({ name: " Ventes LS " }).data
    ).toEqual({ name: "Ventes LS" })
  })

  test("accepte une valeur à zéro : zéro est une modification", () => {
    const result = transactionTypesValidator.validateUpdate({ value: 0 })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ value: 0 })
  })

  test("refuse une modification vide", () => {
    const result = transactionTypesValidator.validateUpdate({})
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Aucune modification à enregistrer."
    )
  })

  test("refuse un nom vide ou une valeur qui n'est pas un nombre", () => {
    expect(
      transactionTypesValidator.validateUpdate({ name: " " }).success
    ).toBe(false)
    expect(
      transactionTypesValidator.validateUpdate({ value: "1" }).success
    ).toBe(false)
  })
})

describe("validateList", () => {
  test("sans paramètre : défauts de pagination et de tri", () => {
    expect(transactionTypesValidator.validateList({}).data).toEqual({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
  })

  test("lit les nombres écrits en texte (query string) et le tri par valeur", () => {
    expect(
      transactionTypesValidator.validateList({
        page: "2",
        pageSize: "10",
        orderBy: "value",
        orderDirection: "asc",
      }).data
    ).toMatchObject({ page: 2, pageSize: 10, orderBy: "value" })
  })

  test("refuse une colonne de tri inconnue ou une taille de page excessive", () => {
    for (const query of [{ orderBy: "position" }, { pageSize: "1000" }]) {
      expect(transactionTypesValidator.validateList(query).success).toBe(false)
    }
  })
})

describe("validateDeleteMany", () => {
  test("retire les doublons", () => {
    expect(
      transactionTypesValidator.validateDeleteMany({ ids: ["a", "b", "a"] })
        .data
    ).toEqual({ ids: ["a", "b"] })
  })

  test("refuse une sélection vide ou de plus de 100 identifiants", () => {
    expect(
      transactionTypesValidator.validateDeleteMany({ ids: [] }).success
    ).toBe(false)
    expect(
      transactionTypesValidator.validateDeleteMany({
        ids: Array.from({ length: 101 }, (_, index) => `id-${index}`),
      }).success
    ).toBe(false)
  })
})

describe("validateId", () => {
  test("refuse un identifiant vide", () => {
    expect(transactionTypesValidator.validateId(" ").success).toBe(false)
    expect(transactionTypesValidator.validateId("type-id").data).toBe("type-id")
  })
})
