// @vitest-environment node
import { describe, expect, test } from "vitest"

import { DELETE_MANY_PROPERTIES_MAX } from "../dto/schema"
import { propertiesValidator } from "../dto/validator"

describe("validateList", () => {
  test("sans argument : première page, défauts", () => {
    expect(propertiesValidator.validateList({})).toMatchObject({
      success: true,
      data: {
        page: 1,
        pageSize: 25,
        orderBy: "createdAt",
        orderDirection: "desc",
        search: "",
      },
    })
  })

  test("convertit la query string : nombres, booléens, filtres", () => {
    expect(
      propertiesValidator.validateList({
        page: "3",
        pageSize: "10",
        search: "  vespucci ",
        typeId: "type-id",
        categoryId: "category-id",
        commercialMode: "both",
        isOnline: "true",
        isAvailable: "false",
        orderBy: "rentalPrice",
        orderDirection: "asc",
      })
    ).toMatchObject({
      success: true,
      data: {
        page: 3,
        pageSize: 10,
        search: "vespucci",
        typeId: "type-id",
        categoryId: "category-id",
        commercialMode: "both",
        isOnline: true,
        isAvailable: false,
        orderBy: "rentalPrice",
        orderDirection: "asc",
      },
    })
  })

  test("refuse un tri, un mode, un filtre ou une taille de page inconnus", () => {
    for (const query of [
      { orderBy: "deletedAt" },
      { orderBy: "chestCapacity" },
      { commercialMode: "gift" },
      { commercialMode: "rent" },
      { isOnline: "oui" },
      { isAvailable: "1" },
      { page: "0" },
      { page: "abc" },
      { pageSize: "101" },
      { typeId: "" },
      { search: "a".repeat(101) },
    ]) {
      expect(propertiesValidator.validateList(query).success).toBe(false)
    }
  })
})

describe("validateDeleteMany", () => {
  test("un identifiant coché deux fois ne compte qu'une fois", () => {
    expect(
      propertiesValidator.validateDeleteMany({ ids: ["a", "b", "a"] })
    ).toMatchObject({ success: true, data: { ids: ["a", "b"] } })
  })

  test("refuse une sélection vide, trop grande ou un identifiant vide", () => {
    expect(propertiesValidator.validateDeleteMany({ ids: [] }).success).toBe(
      false
    )
    expect(
      propertiesValidator.validateDeleteMany({
        ids: Array.from(
          { length: DELETE_MANY_PROPERTIES_MAX + 1 },
          (_, index) => `id-${index}`
        ),
      }).success
    ).toBe(false)
    expect(
      propertiesValidator.validateDeleteMany({ ids: ["a", " "] }).success
    ).toBe(false)
  })
})

describe.each([
  ["validateSetAvailableMany", "isAvailable"],
  ["validateSetOnlineMany", "isOnline"],
] as const)("%s", (method, field) => {
  const validate = (data: unknown) => propertiesValidator[method](data)

  test("accepte des ids et un booléen ; un identifiant coché deux fois ne compte qu'une fois", () => {
    expect(validate({ ids: ["a", "b", "a"], [field]: true })).toMatchObject({
      success: true,
      data: { ids: ["a", "b"], [field]: true },
    })
    expect(validate({ ids: ["a"], [field]: false })).toMatchObject({
      success: true,
      data: { [field]: false },
    })
  })

  test("refuse une sélection vide, trop grande ou un identifiant vide", () => {
    expect(validate({ ids: [], [field]: true }).success).toBe(false)
    expect(
      validate({
        ids: Array.from(
          { length: DELETE_MANY_PROPERTIES_MAX + 1 },
          (_, index) => `id-${index}`
        ),
        [field]: true,
      }).success
    ).toBe(false)
    expect(validate({ ids: ["a", " "], [field]: true }).success).toBe(false)
  })

  test("refuse une valeur absente ou qui n'est pas un booléen (le texte « true » n'en est pas un)", () => {
    expect(validate({ ids: ["a"] }).success).toBe(false)
    expect(validate({ ids: ["a"], [field]: "true" }).success).toBe(false)
    expect(validate({ ids: ["a"], [field]: 1 }).success).toBe(false)
  })
})

describe("validateData", () => {
  const DATA = {
    name: "Villa",
    typeId: "t",
    categoryId: "c",
    tagline: "Accroche",
    address: "4 Vespucci",
    commercialMode: "both",
    rentalPrice: 250,
    salePrice: 30000,
  }

  test("les données du bien, sans photos : défauts posés, prix et capacité enregistrés en nombres", () => {
    expect(propertiesValidator.validateData(DATA)).toMatchObject({
      success: true,
      data: {
        isOnline: true,
        isAvailable: true,
        chestType: "none",
        chestCapacity: 0,
        mapView: null,
      },
    })
  })

  test("les photos n'en font pas partie", () => {
    const result = propertiesValidator.validateData({
      ...DATA,
      photos: [{ id: "m1" }],
    })
    expect(result.data).not.toHaveProperty("photos")
  })
})
