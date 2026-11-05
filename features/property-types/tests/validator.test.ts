// @vitest-environment node
import { describe, expect, test } from "vitest"

import { propertyTypesValidator } from "../dto/validator"

describe("validateCreate", () => {
  test("accepte un type complet et retire les espaces autour du nom", () => {
    const result = propertyTypesValidator.validateCreate({
      name: "  Prestige Sud ",
      isVisible: false,
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      name: "Prestige Sud",
      isVisible: false,
    })
  })

  test("la visibilité est facultative : le type est visible par défaut", () => {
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

  test("la table ne porte plus de position : une position envoyée est ignorée", () => {
    const result = propertyTypesValidator.validateCreate({
      name: "Garage",
      position: 6,
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ name: "Garage", isVisible: true })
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

  test("une position seule ne fait pas une modification : elle est ignorée", () => {
    expect(propertyTypesValidator.validateUpdate({ position: 3 }).success).toBe(
      false
    )
  })

  test("refuse une modification vide", () => {
    const result = propertyTypesValidator.validateUpdate({})
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Aucune modification à enregistrer."
    )
  })

  test("refuse un nom vide", () => {
    expect(propertyTypesValidator.validateUpdate({ name: " " }).success).toBe(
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
        orderBy: "name",
        orderDirection: "asc",
      }).data
    ).toMatchObject({
      page: 2,
      pageSize: 10,
      isVisible: false,
      orderBy: "name",
      orderDirection: "asc",
    })
  })

  test("refuse une colonne de tri inconnue, une page invalide ou un filtre invalide", () => {
    for (const query of [
      { orderBy: "deletedAt" },
      { orderBy: "position" },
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

describe("validateSetVisibilityMany", () => {
  test("accepte des ids et une valeur, retire les doublons", () => {
    const result = propertyTypesValidator.validateSetVisibilityMany({
      ids: ["a", "b", "a"],
      isVisible: false,
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ ids: ["a", "b"], isVisible: false })
  })

  test("refuse une sélection vide, ou de plus de 100 ids", () => {
    for (const ids of [[], Array.from({ length: 101 }, (_, i) => `id-${i}`)]) {
      expect(
        propertyTypesValidator.validateSetVisibilityMany({
          ids,
          isVisible: true,
        }).success
      ).toBe(false)
    }
  })

  test("la valeur est un booléen obligatoire", () => {
    for (const isVisible of [undefined, "true", 1, null]) {
      const result = propertyTypesValidator.validateSetVisibilityMany({
        ids: ["a"],
        isVisible,
      })
      expect(result.success).toBe(false)
    }
    expect(
      propertyTypesValidator.validateSetVisibilityMany({ ids: ["a"] }).error
        ?.issues[0].message
    ).toBe("Indiquez si les types sont visibles.")
  })
})

describe("validateId", () => {
  test("refuse un identifiant vide", () => {
    expect(propertyTypesValidator.validateId(" ").success).toBe(false)
    expect(propertyTypesValidator.validateId("type-id").data).toBe("type-id")
  })
})
