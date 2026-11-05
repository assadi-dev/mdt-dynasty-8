// @vitest-environment node
import { describe, expect, test } from "vitest"

import { propertyCategoriesValidator } from "../dto/validator"

describe("validateCreate", () => {
  test("accepte une catégorie et retire les espaces autour du nom", () => {
    const result = propertyCategoriesValidator.validateCreate({
      name: "  Luxe ",
    })
    expect(result.success).toBe(true)
    // Visible par défaut.
    expect(result.data).toEqual({ name: "Luxe", isVisible: true })
  })

  test("accepte une visibilité, refuse ce qui n'est pas un booléen", () => {
    expect(
      propertyCategoriesValidator.validateCreate({
        name: "Luxe",
        isVisible: false,
      }).data
    ).toEqual({ name: "Luxe", isVisible: false })
    expect(
      propertyCategoriesValidator.validateCreate({
        name: "Luxe",
        isVisible: "true",
      }).success
    ).toBe(false)
  })

  test("le nom est obligatoire", () => {
    for (const name of ["", "   ", undefined]) {
      expect(propertyCategoriesValidator.validateCreate({ name }).success).toBe(
        false
      )
    }
    expect(
      propertyCategoriesValidator.validateCreate({ name: " " }).error?.issues[0]
        .message
    ).toBe("Saisissez le nom de la catégorie.")
  })

  test("refuse un nom trop long", () => {
    expect(
      propertyCategoriesValidator.validateCreate({ name: "a".repeat(61) })
        .success
    ).toBe(false)
    expect(
      propertyCategoriesValidator.validateCreate({ name: "a".repeat(60) })
        .success
    ).toBe(true)
  })
})

describe("validateUpdate", () => {
  test("accepte le nom", () => {
    expect(
      propertyCategoriesValidator.validateUpdate({ name: " Standard " }).data
    ).toEqual({ name: "Standard" })
  })

  test("accepte la visibilité seule : le nom reste absent (pas de valeur par défaut)", () => {
    const result = propertyCategoriesValidator.validateUpdate({
      isVisible: false,
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ isVisible: false })
  })

  test("refuse une modification vide ou un nom vide", () => {
    const empty = propertyCategoriesValidator.validateUpdate({})
    expect(empty.success).toBe(false)
    expect(empty.error?.issues[0].message).toBe(
      "Aucune modification à enregistrer."
    )
    expect(
      propertyCategoriesValidator.validateUpdate({ name: " " }).success
    ).toBe(false)
  })
})

describe("validateList", () => {
  test("sans paramètre : défauts de pagination et de tri", () => {
    expect(propertyCategoriesValidator.validateList({}).data).toEqual({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
  })

  test("lit les nombres écrits en texte (query string)", () => {
    expect(
      propertyCategoriesValidator.validateList({
        page: "2",
        pageSize: "10",
        orderBy: "name",
        orderDirection: "asc",
      }).data
    ).toMatchObject({ page: 2, pageSize: 10, orderBy: "name" })
  })

  test("refuse une colonne de tri inconnue ou une taille de page excessive", () => {
    for (const query of [{ orderBy: "position" }, { pageSize: "1000" }]) {
      expect(propertyCategoriesValidator.validateList(query).success).toBe(
        false
      )
    }
  })
})

describe("validateDeleteMany", () => {
  test("retire les doublons", () => {
    expect(
      propertyCategoriesValidator.validateDeleteMany({ ids: ["a", "b", "a"] })
        .data
    ).toEqual({ ids: ["a", "b"] })
  })

  test("refuse une sélection vide ou de plus de 100 identifiants", () => {
    expect(
      propertyCategoriesValidator.validateDeleteMany({ ids: [] }).success
    ).toBe(false)
    expect(
      propertyCategoriesValidator.validateDeleteMany({
        ids: Array.from({ length: 101 }, (_, index) => `id-${index}`),
      }).success
    ).toBe(false)
  })
})

describe("validateSetVisibilityMany", () => {
  test("accepte des ids et une valeur, retire les doublons", () => {
    const result = propertyCategoriesValidator.validateSetVisibilityMany({
      ids: ["a", "b", "a"],
      isVisible: false,
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ ids: ["a", "b"], isVisible: false })
  })

  test("refuse une sélection vide, ou de plus de 100 ids", () => {
    for (const ids of [[], Array.from({ length: 101 }, (_, i) => `id-${i}`)]) {
      expect(
        propertyCategoriesValidator.validateSetVisibilityMany({
          ids,
          isVisible: true,
        }).success
      ).toBe(false)
    }
  })

  test("la valeur est un booléen obligatoire", () => {
    for (const isVisible of [undefined, "true", 1, null]) {
      expect(
        propertyCategoriesValidator.validateSetVisibilityMany({
          ids: ["a"],
          isVisible,
        }).success
      ).toBe(false)
    }
    expect(
      propertyCategoriesValidator.validateSetVisibilityMany({ ids: ["a"] })
        .error?.issues[0].message
    ).toBe("Indiquez si les catégories sont visibles.")
  })
})

describe("validateId", () => {
  test("refuse un identifiant vide", () => {
    expect(propertyCategoriesValidator.validateId(" ").success).toBe(false)
    expect(propertyCategoriesValidator.validateId("cat-id").data).toBe("cat-id")
  })
})

describe("validateSeedFile", () => {
  test("lit `[{ name, is_visible }]` : chaque entrée devient une catégorie, `is_visible` absent vaut visible", () => {
    const result = propertyCategoriesValidator.validateSeedFile([
      { name: "  Garage ", is_visible: false },
      { name: "Bureau", is_visible: true },
      { name: "Appartement" },
    ])
    expect(result.success).toBe(true)
    expect(result.data).toEqual([
      { name: "Garage", isVisible: false },
      { name: "Bureau", isVisible: true },
      { name: "Appartement", isVisible: true },
    ])
  })

  test("refuse un fichier vide, qui n'est pas une liste, ou dont une entrée est invalide", () => {
    for (const bad of [
      [],
      {},
      "texte",
      [{ name: "   " }],
      [{ name: "a".repeat(61) }],
      [{ nom: "Garage" }],
      [{ name: "Garage", is_visible: "true" }],
    ]) {
      expect(propertyCategoriesValidator.validateSeedFile(bad).success).toBe(
        false
      )
    }
    expect(
      propertyCategoriesValidator.validateSeedFile([]).error?.issues[0].message
    ).toBe("Aucune catégorie dans le fichier d'amorçage.")
  })
})
