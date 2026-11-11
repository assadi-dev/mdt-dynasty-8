// @vitest-environment node
import { describe, expect, test } from "vitest"

import { transactionTypesValidator } from "../dto/validator"

describe("validateCreate", () => {
  test("accepte un nom, un pourcentage entier, un opérateur et un mode de commercialisation, et retire les espaces autour du nom", () => {
    const result = transactionTypesValidator.validateCreate({
      name: "  Location LS ",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
  })

  test("accepte les deux opérateurs", () => {
    for (const operator of ["increase", "decrease"]) {
      const result = transactionTypesValidator.validateCreate({
        name: "Ventes LS",
        value: 10,
        operator,
        commercialMode: "rental",
      })
      expect(result.success).toBe(true)
      expect(result.data?.operator).toBe(operator)
    }
  })

  test("accepte les bornes : 0 et 100", () => {
    for (const value of [0, 1, 20, 99, 100]) {
      const result = transactionTypesValidator.validateCreate({
        name: "Ventes LS",
        value,
        operator: "increase",
        commercialMode: "rental",
      })
      expect(result.success).toBe(true)
      expect(result.data?.value).toBe(value)
    }
  })

  test("le nom est obligatoire", () => {
    for (const name of ["", "   ", undefined]) {
      expect(
        transactionTypesValidator.validateCreate({
          name,
          value: 1,
          operator: "increase",
          commercialMode: "rental",
        }).success
      ).toBe(false)
    }
    expect(
      transactionTypesValidator.validateCreate({
        name: " ",
        value: 1,
        operator: "increase",
        commercialMode: "rental",
      }).error?.issues[0].message
    ).toBe("Saisissez le nom du type.")
  })

  test("refuse un nom trop long", () => {
    expect(
      transactionTypesValidator.validateCreate({
        name: "a".repeat(61),
        value: 1,
        operator: "increase",
        commercialMode: "rental",
      }).success
    ).toBe(false)
    expect(
      transactionTypesValidator.validateCreate({
        name: "a".repeat(60),
        value: 1,
        operator: "increase",
        commercialMode: "rental",
      }).success
    ).toBe(true)
  })

  test("la valeur est obligatoire : un nombre entier, positif ou nul, de 100 au plus", () => {
    for (const value of [
      undefined,
      null,
      "20",
      "",
      NaN,
      Infinity,
      -Infinity,
      0.8,
      12.5,
      -1,
      -20,
      101,
    ]) {
      const result = transactionTypesValidator.validateCreate({
        name: "Ventes LS",
        value,
        operator: "decrease",
        commercialMode: "rental",
      })
      expect(result.success).toBe(false)
    }
  })

  test("les messages de la valeur disent ce qui ne va pas", () => {
    const message = (value: unknown) =>
      transactionTypesValidator.validateCreate({
        name: "Ventes LS",
        value,
        operator: "decrease",
        commercialMode: "rental",
      }).error?.issues[0].message
    expect(message(undefined)).toBe("Saisissez un pourcentage.")
    expect(message(0.8)).toBe("Saisissez un pourcentage entier (20 pour 20 %).")
    expect(message(-5)).toBe("Le pourcentage ne peut pas être négatif.")
    expect(message(150)).toBe("Le pourcentage ne dépasse pas 100.")
  })

  test("l'opérateur est obligatoire : « increase » ou « decrease », rien d'autre", () => {
    for (const operator of [
      undefined,
      null,
      "",
      "reduction",
      "augmentation",
      "plus",
      "INCREASE",
    ]) {
      const result = transactionTypesValidator.validateCreate({
        name: "Ventes LS",
        value: 20,
        operator,
        commercialMode: "rental",
      })
      expect(result.success).toBe(false)
    }
    expect(
      transactionTypesValidator.validateCreate({
        name: "Ventes LS",
        value: 20,
        commercialMode: "sale",
      }).error?.issues[0].message
    ).toBe("Choisissez augmentation ou réduction.")
  })

  test("le mode de commercialisation est obligatoire : « rental » ou « sale », rien d'autre", () => {
    for (const commercialMode of ["rental", "sale"]) {
      expect(
        transactionTypesValidator.validateCreate({
          name: "Ventes LS",
          value: 20,
          operator: "increase",
          commercialMode,
        }).data?.commercialMode
      ).toBe(commercialMode)
    }
    for (const commercialMode of [undefined, null, "", "both", "vente"]) {
      expect(
        transactionTypesValidator.validateCreate({
          name: "Ventes LS",
          value: 20,
          operator: "increase",
          commercialMode,
        }).success
      ).toBe(false)
    }
    expect(
      transactionTypesValidator.validateCreate({
        name: "Ventes LS",
        value: 20,
        operator: "increase",
      }).error?.issues[0].message
    ).toBe("Choisissez location ou vente.")
  })
})

describe("validateUpdate", () => {
  test("accepte un seul champ : les autres restent absents (pas de valeur par défaut)", () => {
    expect(
      transactionTypesValidator.validateUpdate({ value: 15 }).data
    ).toEqual({
      value: 15,
    })
    expect(
      transactionTypesValidator.validateUpdate({ operator: "increase" }).data
    ).toEqual({ operator: "increase" })
    expect(
      transactionTypesValidator.validateUpdate({ commercialMode: "sale" }).data
    ).toEqual({ commercialMode: "sale" })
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

  test("refuse un nom vide, un pourcentage invalide ou un opérateur inconnu", () => {
    for (const change of [
      { name: " " },
      { value: "1" },
      { value: 0.8 },
      { value: -1 },
      { value: 101 },
      { operator: "reduction" },
      { operator: null },
      { commercialMode: "both" },
      { commercialMode: null },
    ]) {
      expect(transactionTypesValidator.validateUpdate(change).success).toBe(
        false
      )
    }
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

  test("filtre par sens : « increase » ou « decrease », rien d'autre ; absent, tous les types", () => {
    expect(
      transactionTypesValidator.validateList({ operator: "decrease" }).data
    ).toMatchObject({ operator: "decrease" })
    expect(transactionTypesValidator.validateList({}).data).not.toHaveProperty(
      "operator"
    )
    for (const operator of ["", "reduction", "INCREASE"]) {
      expect(transactionTypesValidator.validateList({ operator }).success).toBe(
        false
      )
    }
  })

  test("filtre par mode de commercialisation : « rental » ou « sale » ; absent, tous les types", () => {
    expect(
      transactionTypesValidator.validateList({ commercialMode: "sale" }).data
    ).toMatchObject({ commercialMode: "sale" })
    expect(transactionTypesValidator.validateList({}).data).not.toHaveProperty(
      "commercialMode"
    )
    for (const commercialMode of ["", "both", "SALE"]) {
      expect(
        transactionTypesValidator.validateList({ commercialMode }).success
      ).toBe(false)
    }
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

describe("validateSetZoneMany", () => {
  test("accepte un secteur, ou `null` pour détacher, et retire les doublons", () => {
    expect(
      transactionTypesValidator.validateSetZoneMany({
        ids: ["a", "b", "a"],
        zoneId: " zone-id ",
      }).data
    ).toEqual({ ids: ["a", "b"], zoneId: "zone-id" })
    expect(
      transactionTypesValidator.validateSetZoneMany({
        ids: ["a"],
        zoneId: null,
      }).data
    ).toEqual({ ids: ["a"], zoneId: null })
  })

  test("refuse un secteur absent : ne rien envoyer n'est pas détacher", () => {
    const result = transactionTypesValidator.validateSetZoneMany({
      ids: ["a"],
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe("Choisissez un secteur.")
  })

  test("refuse une sélection vide ou de plus de 100 identifiants", () => {
    expect(
      transactionTypesValidator.validateSetZoneMany({ ids: [], zoneId: "z" })
        .success
    ).toBe(false)
    expect(
      transactionTypesValidator.validateSetZoneMany({
        ids: Array.from({ length: 101 }, (_, index) => `id-${index}`),
        zoneId: "z",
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

describe("le secteur (`zoneId`)", () => {
  const base = {
    name: "Location LS",
    value: 20,
    operator: "decrease",
    commercialMode: "rental",
  }

  test("création : le secteur est facultatif ; un identifiant, `null` ou un texte vide sont acceptés tels quels (le service range le vide en `null`)", () => {
    expect(
      transactionTypesValidator.validateCreate(base).data
    ).not.toHaveProperty("zoneId")
    for (const zoneId of ["zone-id", null, ""]) {
      const result = transactionTypesValidator.validateCreate({
        ...base,
        zoneId,
      })
      expect(result.success).toBe(true)
      expect(result.data?.zoneId).toBe(zoneId)
    }
  })

  test("création : l'identifiant du secteur est rogné", () => {
    expect(
      transactionTypesValidator.validateCreate({ ...base, zoneId: " zone-id " })
        .data?.zoneId
    ).toBe("zone-id")
  })

  test("création : un secteur qui n'est pas du texte est refusé", () => {
    expect(
      transactionTypesValidator.validateCreate({ ...base, zoneId: 12 }).success
    ).toBe(false)
  })

  test("modification : `zoneId` seul est une modification (`null` détache la marge)", () => {
    for (const zoneId of ["zone-id", null]) {
      const result = transactionTypesValidator.validateUpdate({ zoneId })
      expect(result.success).toBe(true)
      expect(result.data).toEqual({ zoneId })
    }
  })

  test("liste : filtre par secteurs (une liste), « sans secteur » compris ; un filtre vide est refusé", () => {
    expect(
      transactionTypesValidator.validateList({ zoneIds: "zone-id" }).data
        ?.zoneIds
    ).toEqual(["zone-id"])
    expect(
      transactionTypesValidator.validateList({ zoneIds: "a,none,b" }).data
        ?.zoneIds
    ).toEqual(["a", "none", "b"])
    expect(
      transactionTypesValidator.validateList({ zoneIds: ["a", "b"] }).data
        ?.zoneIds
    ).toEqual(["a", "b"])
    expect(
      transactionTypesValidator.validateList({}).data?.zoneIds
    ).toBeUndefined()
    const empty = transactionTypesValidator.validateList({ zoneIds: "  " })
    expect(empty.success).toBe(false)
    expect(empty.error?.issues[0].message).toBe("Secteur invalide.")
  })
})
