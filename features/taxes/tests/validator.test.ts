// @vitest-environment node
import { describe, expect, test } from "vitest"

import { taxesValidator } from "../dto/validator"

// Une taxe valide, que chaque test modifie d'un champ.
const valid = { name: "Taxe", type: "percent", value: 1 }
const create = (change: Record<string, unknown> = {}) =>
  taxesValidator.validateCreate({ ...valid, ...change })

describe("validateCreate", () => {
  test("accepte un nom, un type et une valeur entière, et retire les espaces autour du nom", () => {
    const result = taxesValidator.validateCreate({
      name: "  Taxe de vente ",
      type: "percent",
      value: 7,
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      name: "Taxe de vente",
      type: "percent",
      value: 7,
    })
  })

  test("la description est facultative : absente, nulle ou rognée", () => {
    expect(create().data).toEqual(valid)
    expect(create({ description: null }).data).toEqual({
      ...valid,
      description: null,
    })
    expect(create({ description: "  Sur les ventes " }).data?.description).toBe(
      "Sur les ventes"
    )
  })

  test("refuse une description trop longue, ou qui n'est pas du texte", () => {
    expect(create({ description: "a".repeat(255) }).success).toBe(true)
    expect(create({ description: "a".repeat(256) }).success).toBe(false)
    expect(create({ description: 12 }).success).toBe(false)
  })

  test("le type est obligatoire : « fixed » ou « percent », rien d'autre", () => {
    for (const type of ["fixed", "percent"]) {
      expect(create({ type }).data?.type).toBe(type)
    }
    for (const type of [undefined, null, "", "fixe", "Percent", "rate", 1]) {
      expect(create({ type }).success).toBe(false)
    }
    expect(create({ type: undefined }).error?.issues[0].message).toBe(
      "Choisissez le type de la taxe."
    )
  })

  test("un pourcentage accepte les bornes 0 et 100", () => {
    for (const value of [0, 1, 7, 99, 100]) {
      const result = create({ value })
      expect(result.success).toBe(true)
      expect(result.data?.value).toBe(value)
    }
  })

  test("un montant fixe accepte de 0 à 1 000 000 $, bien au-delà de 100", () => {
    for (const value of [0, 100, 101, 500, 25_000, 1_000_000]) {
      const result = create({ type: "fixed", value })
      expect(result.success).toBe(true)
      expect(result.data?.value).toBe(value)
    }
    expect(create({ type: "fixed", value: 1_000_001 }).success).toBe(false)
  })

  test("le nom est obligatoire", () => {
    for (const name of ["", "   ", undefined]) {
      expect(create({ name }).success).toBe(false)
    }
    expect(create({ name: " " }).error?.issues[0].message).toBe(
      "Saisissez le nom de la taxe."
    )
  })

  test("refuse un nom trop long", () => {
    expect(create({ name: "a".repeat(61) }).success).toBe(false)
    expect(create({ name: "a".repeat(60) }).success).toBe(true)
  })

  test("la valeur est obligatoire : un nombre entier, positif ou nul, quel que soit le type", () => {
    for (const type of ["percent", "fixed"]) {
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
      ]) {
        expect(create({ type, value }).success).toBe(false)
      }
    }
  })

  test("un pourcentage de plus de 100 est refusé, le même nombre en montant fixe est accepté", () => {
    expect(create({ type: "percent", value: 101 }).success).toBe(false)
    expect(create({ type: "fixed", value: 101 }).success).toBe(true)
  })

  test("les messages de la valeur disent ce qui ne va pas", () => {
    const message = (change: Record<string, unknown>) =>
      create(change).error?.issues[0].message
    expect(message({ value: undefined })).toBe("Saisissez une valeur.")
    expect(message({ value: 7.5 })).toBe("Saisissez un nombre entier.")
    expect(message({ value: -5 })).toBe("La valeur ne peut pas être négative.")
    expect(message({ value: 150 })).toBe("Le taux ne dépasse pas 100.")
    expect(message({ type: "fixed", value: 2_000_000 })).toBe(
      "La valeur ne dépasse pas 1000000."
    )
  })

  test("le message d'un taux trop haut est porté par le champ « valeur »", () => {
    expect(create({ value: 150 }).error?.issues[0].path).toEqual(["value"])
  })
})

describe("validateUpdate", () => {
  test("accepte un seul champ : les autres restent absents (pas de valeur par défaut)", () => {
    expect(taxesValidator.validateUpdate({ value: 15 }).data).toEqual({
      value: 15,
    })
    expect(taxesValidator.validateUpdate({ type: "fixed" }).data).toEqual({
      type: "fixed",
    })
    expect(
      taxesValidator.validateUpdate({ name: " Taxe de luxe " }).data
    ).toEqual({ name: "Taxe de luxe" })
    expect(
      taxesValidator.validateUpdate({ description: " Sur le luxe " }).data
    ).toEqual({ description: "Sur le luxe" })
  })

  test("accepte une valeur à zéro et une description effacée : ce sont des modifications", () => {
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

  test("refuse un nom vide, un type inconnu, une valeur invalide ou une description trop longue", () => {
    for (const change of [
      { name: " " },
      { type: "fixe" },
      { value: "1" },
      { value: 7.5 },
      { value: -1 },
      { value: 1_000_001 },
      { description: "a".repeat(256) },
    ]) {
      expect(taxesValidator.validateUpdate(change).success).toBe(false)
    }
  })

  test("une valeur envoyée seule passe ici : le service la contrôle avec le type enregistré", () => {
    expect(taxesValidator.validateUpdate({ value: 500 }).success).toBe(true)
  })

  test("le type et la valeur envoyés ensemble sont contrôlés : 500 % refusé, 500 $ accepté", () => {
    expect(
      taxesValidator.validateUpdate({ type: "percent", value: 500 }).success
    ).toBe(false)
    expect(
      taxesValidator.validateUpdate({ type: "fixed", value: 500 }).success
    ).toBe(true)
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

  test("lit les nombres écrits en texte (query string) et le tri par valeur ou par type", () => {
    expect(
      taxesValidator.validateList({
        page: "2",
        pageSize: "10",
        orderBy: "value",
        orderDirection: "asc",
      }).data
    ).toMatchObject({ page: 2, pageSize: 10, orderBy: "value" })
    expect(taxesValidator.validateList({ orderBy: "type" }).data?.orderBy).toBe(
      "type"
    )
  })

  test("le filtre « type » est facultatif : fixed ou percent, rien d'autre", () => {
    expect(taxesValidator.validateList({}).data).not.toHaveProperty("type")
    for (const type of ["fixed", "percent"]) {
      expect(taxesValidator.validateList({ type }).data?.type).toBe(type)
    }
    for (const type of ["", "fixe", "Percent", "rate", 1]) {
      expect(taxesValidator.validateList({ type }).success).toBe(false)
    }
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
