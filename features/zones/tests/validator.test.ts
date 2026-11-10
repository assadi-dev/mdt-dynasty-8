// @vitest-environment node
import { describe, expect, test } from "vitest"

import { zonesValidator } from "../dto/validator"

describe("validateCreate", () => {
  test("accepte un nom seul et retire les espaces autour", () => {
    const result = zonesValidator.validateCreate({ name: "  Vinewood " })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ name: "Vinewood" })
  })

  test("refuse un nom absent, vide, fait d'espaces ou qui n'est pas du texte", () => {
    for (const name of [undefined, null, "", "   ", 12]) {
      expect(zonesValidator.validateCreate({ name }).success).toBe(false)
    }
    expect(
      zonesValidator.validateCreate({ name: "" }).error?.issues[0].message
    ).toBe("Saisissez le nom de la zone.")
  })

  test("le nom accepte 60 caractères, pas 61", () => {
    expect(
      zonesValidator.validateCreate({ name: "a".repeat(60) }).success
    ).toBe(true)
    expect(
      zonesValidator.validateCreate({ name: "a".repeat(61) }).success
    ).toBe(false)
  })

  test("la description est facultative : absente, nulle ou rognée", () => {
    expect(zonesValidator.validateCreate({ name: "Port" }).data).toEqual({
      name: "Port",
    })
    expect(
      zonesValidator.validateCreate({ name: "Port", description: null }).data
    ).toEqual({ name: "Port", description: null })
    expect(
      zonesValidator.validateCreate({
        name: "Port",
        description: "  Zone portuaire ",
      }).data?.description
    ).toBe("Zone portuaire")
  })

  test("refuse une description trop longue, ou qui n'est pas du texte", () => {
    const create = (description: unknown) =>
      zonesValidator.validateCreate({ name: "Port", description })
    expect(create("a".repeat(255)).success).toBe(true)
    expect(create("a".repeat(256)).success).toBe(false)
    expect(create(12).success).toBe(false)
  })
})

describe("validateUpdate", () => {
  test("accepte un seul champ", () => {
    expect(zonesValidator.validateUpdate({ name: " Port " }).data).toEqual({
      name: "Port",
    })
    expect(
      zonesValidator.validateUpdate({ description: "Zone portuaire" }).data
    ).toEqual({ description: "Zone portuaire" })
  })

  test("`description: null` est une modification (elle efface la description)", () => {
    const result = zonesValidator.validateUpdate({ description: null })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ description: null })
  })

  test("refuse une modification vide", () => {
    for (const data of [{}, { name: undefined }]) {
      const result = zonesValidator.validateUpdate(data)
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(
        "Aucune modification à enregistrer."
      )
    }
  })

  test("refuse un nom vide ou trop long", () => {
    expect(zonesValidator.validateUpdate({ name: " " }).success).toBe(false)
    expect(
      zonesValidator.validateUpdate({ name: "a".repeat(61) }).success
    ).toBe(false)
  })
})

describe("validateId", () => {
  test("rogne l'identifiant et refuse un identifiant vide", () => {
    expect(zonesValidator.validateId(" zone-id ").data).toBe("zone-id")
    expect(zonesValidator.validateId("  ").success).toBe(false)
    expect(zonesValidator.validateId(undefined).success).toBe(false)
  })
})

describe("validateList", () => {
  test("sans argument : les défauts", () => {
    expect(zonesValidator.validateList({}).data).toEqual({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
  })

  test("relit les nombres écrits en texte (query string) et rogne la recherche", () => {
    expect(
      zonesValidator.validateList({
        page: "2",
        pageSize: "10",
        search: " port ",
        orderBy: "name",
        orderDirection: "asc",
      }).data
    ).toEqual({
      page: 2,
      pageSize: 10,
      search: "port",
      orderBy: "name",
      orderDirection: "asc",
    })
  })

  test("refuse une colonne de tri inconnue, une page invalide et une page trop grande", () => {
    for (const query of [
      { orderBy: "description" },
      { page: "abc" },
      { page: 0 },
      { pageSize: 101 },
      { orderDirection: "up" },
    ]) {
      expect(zonesValidator.validateList(query).success).toBe(false)
    }
  })
})

describe("validateDeleteMany", () => {
  test("retire les doublons et garde l'ordre", () => {
    expect(
      zonesValidator.validateDeleteMany({ ids: ["b", "a", "b"] }).data
    ).toEqual({ ids: ["b", "a"] })
  })

  test("refuse une liste vide, plus de 100 ids, ou un id vide", () => {
    expect(zonesValidator.validateDeleteMany({ ids: [] }).success).toBe(false)
    expect(
      zonesValidator.validateDeleteMany({
        ids: Array.from({ length: 101 }, (_, index) => `id-${index}`),
      }).success
    ).toBe(false)
    expect(zonesValidator.validateDeleteMany({ ids: [" "] }).success).toBe(
      false
    )
    expect(zonesValidator.validateDeleteMany({}).success).toBe(false)
  })
})

describe("validateSeedFile", () => {
  test("accepte une liste de zones, description facultative, noms rognés", () => {
    const result = zonesValidator.validateSeedFile([
      { name: " Nord " },
      { name: "Sud", description: "Le sud" },
    ])
    expect(result.success).toBe(true)
    expect(result.data).toEqual([
      { name: "Nord" },
      { name: "Sud", description: "Le sud" },
    ])
  })

  test("refuse une liste vide, qui n'en est pas une, ou une entrée invalide", () => {
    expect(zonesValidator.validateSeedFile([]).success).toBe(false)
    expect(zonesValidator.validateSeedFile([]).error?.issues[0].message).toBe(
      "Aucune zone dans le fichier d'amorçage."
    )
    for (const bad of [
      { name: "Nord" },
      "Nord",
      [{ name: "" }],
      [{ nom: "Nord" }],
      [{ name: "a".repeat(61) }],
      [{ name: "Nord", description: 12 }],
    ]) {
      expect(zonesValidator.validateSeedFile(bad).success).toBe(false)
    }
  })

  test("le fichier livré (`data/zones.json`) est valide et contient Nord et Sud", async () => {
    const file = (await import("../data/zones.json")).default
    const result = zonesValidator.validateSeedFile(file)
    expect(result.success).toBe(true)
    expect(result.data?.map(({ name }) => name)).toEqual(["Nord", "Sud"])
  })
})
