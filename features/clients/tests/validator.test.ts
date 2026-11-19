// @vitest-environment node
import { describe, expect, test } from "vitest"

import { clientsValidator } from "../dto/validator"

const valid = {
  firstName: "Weston",
  lastName: "Dominic",
  phone: "555-0142",
  gender: "male",
  isDead: false,
}

describe("validateCreate", () => {
  test("accepte une fiche complète et retire les espaces autour du texte", () => {
    const result = clientsValidator.validateCreate({
      ...valid,
      firstName: "  Weston ",
      phone: " 555-0142 ",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual(valid)
  })

  test("le téléphone et isDead sont facultatifs : vide et faux par défaut", () => {
    const result = clientsValidator.validateCreate({
      firstName: "Weston",
      lastName: "Dominic",
      gender: "female",
    })
    expect(result.success).toBe(true)
    expect(result.data).toMatchObject({ phone: "", isDead: false })
  })

  test("prénom, nom et genre sont obligatoires", () => {
    for (const [field, value, message] of [
      ["firstName", "  ", "Saisissez le prénom."],
      ["lastName", "", "Saisissez le nom."],
      ["gender", undefined, "Choisissez un genre."],
    ] as const) {
      const result = clientsValidator.validateCreate({
        ...valid,
        [field]: value,
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(message)
    }
  })

  test("refuse un genre hors de la liste", () => {
    expect(
      clientsValidator.validateCreate({ ...valid, gender: "other" }).success
    ).toBe(false)
  })

  test("refuse un téléphone mal formé ou trop long", () => {
    for (const phone of ["abc", "555-0142 poste 3", "0".repeat(21)]) {
      expect(clientsValidator.validateCreate({ ...valid, phone }).success).toBe(
        false
      )
    }
  })

  test("refuse un nom trop long", () => {
    const result = clientsValidator.validateCreate({
      ...valid,
      lastName: "a".repeat(61),
    })
    expect(result.success).toBe(false)
  })
})

describe("validateCreate : date de création facultative", () => {
  const base = { firstName: "Weston", lastName: "Dominic", gender: "male" }

  test("sans date de création, le DTO est valide et n'en porte pas", () => {
    const result = clientsValidator.validateCreate(base)
    expect(result.success).toBe(true)
    expect(result.data).not.toHaveProperty("createdAt")
  })

  test("avec une date ISO valide, elle est gardée telle quelle (texte)", () => {
    expect(
      clientsValidator.validateCreate({
        ...base,
        createdAt: "2024-11-09T09:17:54.000Z",
      }).data
    ).toMatchObject({ createdAt: "2024-11-09T09:17:54.000Z" })
  })

  test("refuse une date illisible ou dans le futur", () => {
    for (const createdAt of ["hier", "2999-01-01T00:00:00.000Z"]) {
      expect(
        clientsValidator.validateCreate({ ...base, createdAt }).success
      ).toBe(false)
    }
  })
})

describe("validateUpdate", () => {
  test("accepte un seul champ : les autres restent absents (pas de valeur par défaut)", () => {
    const result = clientsValidator.validateUpdate({ isDead: true })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ isDead: true })
  })

  test("accepte un téléphone vide (effacer le numéro)", () => {
    const result = clientsValidator.validateUpdate({ phone: "" })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ phone: "" })
  })

  test("refuse une modification vide", () => {
    for (const dto of [{}, { firstName: undefined }]) {
      const result = clientsValidator.validateUpdate(dto)
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(
        "Aucune modification à enregistrer."
      )
    }
  })

  test("applique les mêmes règles qu'à la création sur les champs envoyés", () => {
    expect(clientsValidator.validateUpdate({ firstName: " " }).success).toBe(
      false
    )
    expect(clientsValidator.validateUpdate({ gender: "x" }).success).toBe(false)
    expect(clientsValidator.validateUpdate({ phone: "abc" }).success).toBe(
      false
    )
  })
})

describe("validateList", () => {
  test("sans filtre : première page, défauts de tri", () => {
    const result = clientsValidator.validateList({})
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
  })

  test("garde les filtres, retire les espaces de la recherche", () => {
    const result = clientsValidator.validateList({
      search: "  jean dupont ",
      gender: "female",
      isDead: false,
      orderBy: "lastName",
      orderDirection: "asc",
      page: 3,
      pageSize: 10,
    })
    expect(result.success).toBe(true)
    expect(result.data).toMatchObject({
      search: "jean dupont",
      gender: "female",
      isDead: false,
      orderBy: "lastName",
      orderDirection: "asc",
      page: 3,
      pageSize: 10,
    })
  })

  test("accepte les paramètres écrits en texte, comme dans une query string", () => {
    const result = clientsValidator.validateList({
      page: "2",
      pageSize: "10",
      isDead: "false",
    })
    expect(result.success).toBe(true)
    expect(result.data).toMatchObject({ page: 2, pageSize: 10, isDead: false })
    expect(
      clientsValidator.validateList({ isDead: "true" }).data
    ).toMatchObject({ isDead: true })
  })

  test("refuse un nombre ou un booléen en texte mal formé", () => {
    for (const dto of [
      { page: "abc" },
      { page: "" },
      { page: "1.5" },
      { page: "0" },
      { pageSize: "101" },
      { isDead: "peut-être" },
      { isDead: "" },
      { isDead: 1 },
    ]) {
      expect(clientsValidator.validateList(dto).success).toBe(false)
    }
  })

  test("refuse une page, une taille ou un tri invalides", () => {
    for (const dto of [
      { page: 0 },
      { page: 1.5 },
      { pageSize: 0 },
      { pageSize: 101 },
      { orderBy: "phone" },
      { orderDirection: "up" },
      { gender: "other" },
    ]) {
      expect(clientsValidator.validateList(dto).success).toBe(false)
    }
  })
})

describe("validateDeleteMany", () => {
  test("accepte une liste d'identifiants et retire les doublons", () => {
    const result = clientsValidator.validateDeleteMany({
      ids: ["a", "b", "a"],
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ ids: ["a", "b"] })
  })

  test("refuse une liste vide, un identifiant vide ou trop d'identifiants", () => {
    for (const ids of [
      [],
      ["a", " "],
      Array.from({ length: 101 }, (_, i) => `id-${i}`),
    ]) {
      expect(clientsValidator.validateDeleteMany({ ids }).success).toBe(false)
    }
  })
})

describe("validateDeclareDeathMany", () => {
  test("accepte une liste d'identifiants et l'état demandé ; retire les doublons", () => {
    const result = clientsValidator.validateDeclareDeathMany({
      ids: ["a", "b", "a"],
      isDead: true,
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ ids: ["a", "b"], isDead: true })
    // `false` retire le décès : une valeur valide, pas une valeur absente.
    expect(
      clientsValidator.validateDeclareDeathMany({ ids: ["a"], isDead: false })
        .data
    ).toEqual({ ids: ["a"], isDead: false })
  })

  test("refuse une liste vide, un identifiant vide ou trop d'identifiants", () => {
    for (const ids of [
      [],
      ["a", " "],
      Array.from({ length: 101 }, (_, i) => `id-${i}`),
    ]) {
      expect(
        clientsValidator.validateDeclareDeathMany({ ids, isDead: true }).success
      ).toBe(false)
    }
  })

  test("l'état est obligatoire et doit être un booléen", () => {
    for (const isDead of [undefined, null, "true", 1]) {
      expect(
        clientsValidator.validateDeclareDeathMany({ ids: ["a"], isDead })
          .success
      ).toBe(false)
    }
  })
})

describe("validateId", () => {
  test("refuse un identifiant vide", () => {
    expect(clientsValidator.validateId("  ").success).toBe(false)
    expect(clientsValidator.validateId("abc").success).toBe(true)
  })
})
