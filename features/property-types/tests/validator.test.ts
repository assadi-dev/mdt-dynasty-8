// @vitest-environment node
import { describe, expect, test } from "vitest"

import { propertyTypesValidator } from "../dto/validator"

describe("validateCreate", () => {
  test("accepte un type complet et retire les espaces autour du nom", () => {
    const result = propertyTypesValidator.validateCreate({
      name: "  Prestige Sud ",
      position: 6,
      isVisible: false,
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      name: "Prestige Sud",
      position: 6,
      isVisible: false,
    })
  })

  test("la position est facultative (décidée par le service) et le type visible par défaut", () => {
    const result = propertyTypesValidator.validateCreate({ name: "Garage" })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ name: "Garage", isVisible: true })
  })

  test("le nom est obligatoire", () => {
    for (const name of ["", "   ", undefined]) {
      const result = propertyTypesValidator.validateCreate({ name })
      expect(result.success).toBe(false)
    }
    expect(
      propertyTypesValidator.validateCreate({ name: " " }).error?.issues[0]
        .message
    ).toBe("Saisissez le nom du type.")
  })

  test("refuse un nom trop long", () => {
    expect(
      propertyTypesValidator.validateCreate({ name: "a".repeat(61) }).success
    ).toBe(false)
    expect(
      propertyTypesValidator.validateCreate({ name: "a".repeat(60) }).success
    ).toBe(true)
  })

  test("refuse une position qui n'est pas un entier de 1 à 9999", () => {
    for (const position of [0, -1, 1.5, 10000, "2", null]) {
      expect(
        propertyTypesValidator.validateCreate({ name: "Garage", position })
          .success
      ).toBe(false)
    }
  })

  test("refuse une visibilité qui n'est pas un booléen", () => {
    expect(
      propertyTypesValidator.validateCreate({
        name: "Garage",
        isVisible: "true",
      }).success
    ).toBe(false)
  })
})

describe("validateUpdate", () => {
  test("accepte un seul champ : les autres restent absents (pas de valeur par défaut)", () => {
    const result = propertyTypesValidator.validateUpdate({ isVisible: false })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ isVisible: false })
  })

  test("accepte la position seule", () => {
    expect(propertyTypesValidator.validateUpdate({ position: 3 }).data).toEqual(
      { position: 3 }
    )
  })

  test("refuse une modification vide", () => {
    const result = propertyTypesValidator.validateUpdate({})
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Aucune modification à enregistrer."
    )
  })

  test("refuse un nom vide ou une position invalide", () => {
    expect(propertyTypesValidator.validateUpdate({ name: " " }).success).toBe(
      false
    )
    expect(propertyTypesValidator.validateUpdate({ position: 0 }).success).toBe(
      false
    )
  })
})

describe("validateList", () => {
  test("sans paramètre : défauts de pagination et de tri", () => {
    expect(propertyTypesValidator.validateList({}).data).toEqual({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
  })

  test("lit les nombres et les booléens écrits en texte (query string)", () => {
    expect(
      propertyTypesValidator.validateList({
        page: "2",
        pageSize: "10",
        isVisible: "false",
        orderBy: "position",
        orderDirection: "asc",
      }).data
    ).toMatchObject({
      page: 2,
      pageSize: 10,
      isVisible: false,
      orderBy: "position",
      orderDirection: "asc",
    })
  })

  test("refuse une colonne de tri inconnue, une page invalide ou un filtre invalide", () => {
    for (const query of [
      { orderBy: "deletedAt" },
      { page: "abc" },
      { pageSize: "1000" },
      { isVisible: "peut-être" },
    ]) {
      expect(propertyTypesValidator.validateList(query).success).toBe(false)
    }
  })
})

describe("validateDeleteMany", () => {
  test("retire les doublons", () => {
    expect(
      propertyTypesValidator.validateDeleteMany({ ids: ["a", "b", "a"] }).data
    ).toEqual({ ids: ["a", "b"] })
  })

  test("refuse une sélection vide ou de plus de 100 identifiants", () => {
    expect(propertyTypesValidator.validateDeleteMany({ ids: [] }).success).toBe(
      false
    )
    expect(
      propertyTypesValidator.validateDeleteMany({
        ids: Array.from({ length: 101 }, (_, index) => `id-${index}`),
      }).success
    ).toBe(false)
  })
})

describe("validateId", () => {
  test("refuse un identifiant vide", () => {
    expect(propertyTypesValidator.validateId(" ").success).toBe(false)
    expect(propertyTypesValidator.validateId("type-id").data).toBe("type-id")
  })
})
