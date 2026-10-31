// @vitest-environment node
import { describe, expect, test } from "vitest"

import { saleLocationsValidator } from "../dto/validator"

const valid = {
  clientId: "client-id",
  propertyId: "property-id",
  transactionTypeId: "type-id",
  keyCount: 2,
  keyNumber: "5049",
}

describe("validateCreate", () => {
  test("accepte le minimum : défauts « En cours » et aucune taxe, ni prix négocié ni facture", () => {
    const result = saleLocationsValidator.validateCreate(valid)
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      ...valid,
      taxIds: [],
      status: "ongoing",
    })
  })

  test("garde le prix négocié, les taxes (sans doublon, dans l'ordre), le statut et la facture rognée", () => {
    const result = saleLocationsValidator.validateCreate({
      ...valid,
      basePrice: 55,
      taxIds: ["b", "a", "b"],
      status: "terminated",
      invoiceNumber: " F-2026-0142 ",
      keyNumber: " 5049 ",
    })
    expect(result.data).toMatchObject({
      basePrice: 55,
      taxIds: ["b", "a"],
      status: "terminated",
      invoiceNumber: "F-2026-0142",
      keyNumber: "5049",
    })
  })

  test("le client, le bien et le type sont obligatoires, avec un message qui dit lequel", () => {
    const message = (field: string, value: unknown) =>
      saleLocationsValidator.validateCreate({ ...valid, [field]: value }).error
        ?.issues[0].message
    for (const value of [undefined, "", "   "]) {
      expect(message("clientId", value)).toBe("Choisissez un client.")
      expect(message("propertyId", value)).toBe("Choisissez un bien.")
      expect(message("transactionTypeId", value)).toBe(
        "Choisissez un type de transaction."
      )
    }
  })

  test("le statut est l'un des cinq de la V1", () => {
    for (const status of [
      "ongoing",
      "terminated",
      "search",
      "missing",
      "deceased",
    ]) {
      expect(
        saleLocationsValidator.validateCreate({ ...valid, status }).data?.status
      ).toBe(status)
    }
    for (const status of ["", "En cours", "ONGOING", null]) {
      expect(
        saleLocationsValidator.validateCreate({ ...valid, status }).success
      ).toBe(false)
    }
  })

  test("le nombre de clés est un entier de 1 à 99", () => {
    for (const keyCount of [1, 2, 99]) {
      expect(
        saleLocationsValidator.validateCreate({ ...valid, keyCount }).success
      ).toBe(true)
    }
    for (const keyCount of [undefined, null, "2", 0, -1, 1.5, 100, NaN]) {
      expect(
        saleLocationsValidator.validateCreate({ ...valid, keyCount }).success
      ).toBe(false)
    }
  })

  test("le numéro de clé est obligatoire et de 50 caractères au plus", () => {
    for (const keyNumber of [undefined, "", "   ", "a".repeat(51)]) {
      expect(
        saleLocationsValidator.validateCreate({ ...valid, keyNumber }).success
      ).toBe(false)
    }
    expect(
      saleLocationsValidator.validateCreate({
        ...valid,
        keyNumber: "a".repeat(50),
      }).success
    ).toBe(true)
    expect(
      saleLocationsValidator.validateCreate({ ...valid, keyNumber: "" }).error
        ?.issues[0].message
    ).toBe("Saisissez le numéro de la clé.")
  })

  test("le prix négocié est un entier d'au moins 1 $", () => {
    for (const basePrice of [1, 60, 2_000_000_000]) {
      expect(
        saleLocationsValidator.validateCreate({ ...valid, basePrice }).success
      ).toBe(true)
    }
    for (const basePrice of [0, -5, 60.5, "60", NaN, 2_000_000_001]) {
      expect(
        saleLocationsValidator.validateCreate({ ...valid, basePrice }).success
      ).toBe(false)
    }
  })

  test("refuse trop de taxes, une taxe vide, ou ce qui n'est pas une liste", () => {
    expect(
      saleLocationsValidator.validateCreate({
        ...valid,
        taxIds: Array.from({ length: 21 }, (_, i) => `tax-${i}`),
      }).success
    ).toBe(false)
    for (const taxIds of [[""], ["  "], "tax-1", null]) {
      expect(
        saleLocationsValidator.validateCreate({ ...valid, taxIds }).success
      ).toBe(false)
    }
  })

  test("la facture est facultative : vide ou absente passe, trop longue non", () => {
    for (const invoiceNumber of [undefined, null, "", "F-1"]) {
      expect(
        saleLocationsValidator.validateCreate({ ...valid, invoiceNumber })
          .success
      ).toBe(true)
    }
    expect(
      saleLocationsValidator.validateCreate({
        ...valid,
        invoiceNumber: "a".repeat(51),
      }).success
    ).toBe(false)
  })

  test("ne garde ni le vendeur, ni le total, ni la marge, ni le taux : ils ne viennent jamais du corps", () => {
    const result = saleLocationsValidator.validateCreate({
      ...valid,
      sellerId: "autre",
      total: 1,
      margin: { name: "x", value: 100, operator: "decrease" },
      taxes: [{ name: "y", value: 0 }],
    })
    expect(result.success).toBe(true)
    expect(result.data).not.toHaveProperty("sellerId")
    expect(result.data).not.toHaveProperty("total")
    expect(result.data).not.toHaveProperty("margin")
    expect(result.data).not.toHaveProperty("taxes")
  })
})

describe("validateUpdate", () => {
  test("accepte un seul champ : les autres restent absents (pas de valeur par défaut)", () => {
    expect(
      saleLocationsValidator.validateUpdate({ status: "search" }).data
    ).toEqual({ status: "search" })
    expect(saleLocationsValidator.validateUpdate({ keyCount: 3 }).data).toEqual(
      { keyCount: 3 }
    )
    expect(
      saleLocationsValidator.validateUpdate({ keyNumber: " 77 " }).data
    ).toEqual({ keyNumber: "77" })
  })

  test("la facture peut s'effacer (null ou vide), l'omettre la laisse", () => {
    expect(
      saleLocationsValidator.validateUpdate({ invoiceNumber: null }).data
    ).toEqual({ invoiceNumber: null })
    expect(
      saleLocationsValidator.validateUpdate({ invoiceNumber: "  " }).data
    ).toEqual({ invoiceNumber: "" })
  })

  test("refuse une modification vide", () => {
    const result = saleLocationsValidator.validateUpdate({})
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Aucune modification à enregistrer."
    )
  })

  test("le prix, la marge, les taxes, le client, le bien et le type sont figés : ignorés", () => {
    const result = saleLocationsValidator.validateUpdate({
      status: "terminated",
      basePrice: 1,
      total: 1,
      clientId: "autre",
      taxes: [],
    })
    expect(result.data).toEqual({ status: "terminated" })
    expect(
      saleLocationsValidator.validateUpdate({ basePrice: 1, total: 1 }).success
    ).toBe(false)
  })

  test("refuse un statut inconnu, un nombre de clés invalide ou un numéro vide", () => {
    for (const change of [
      { status: "En cours" },
      { keyCount: 0 },
      { keyCount: 1.5 },
      { keyNumber: " " },
    ]) {
      expect(saleLocationsValidator.validateUpdate(change).success).toBe(false)
    }
  })
})

describe("validateList", () => {
  test("sans paramètre : défauts de pagination et tri par date décroissante", () => {
    expect(saleLocationsValidator.validateList({}).data).toEqual({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
  })

  test("lit les nombres écrits en texte (query string) et chaque colonne de tri", () => {
    expect(
      saleLocationsValidator.validateList({
        page: "2",
        pageSize: "10",
        orderBy: "total",
        orderDirection: "asc",
      }).data
    ).toMatchObject({ page: 2, pageSize: 10, orderBy: "total" })
    for (const orderBy of [
      "createdAt",
      "total",
      "status",
      "keyNumber",
      "invoiceNumber",
      "property",
      "client",
      "seller",
    ]) {
      expect(saleLocationsValidator.validateList({ orderBy }).success).toBe(
        true
      )
    }
  })

  test("les filtres sont facultatifs et se lisent tels quels", () => {
    expect(
      saleLocationsValidator.validateList({
        status: "missing",
        commercialMode: "sale",
        transactionTypeId: "t",
        categoryId: "cat",
        propertyTypeId: "type",
        clientId: "c",
        propertyId: "p",
        sellerId: "s",
      }).data
    ).toMatchObject({
      status: "missing",
      commercialMode: "sale",
      transactionTypeId: "t",
      categoryId: "cat",
      propertyTypeId: "type",
      clientId: "c",
      propertyId: "p",
      sellerId: "s",
    })
    expect(saleLocationsValidator.validateList({}).data).not.toHaveProperty(
      "status"
    )
  })

  test("refuse un statut ou un mode inconnu, une colonne de tri inconnue ou une page trop grande", () => {
    for (const query of [
      { status: "En cours" },
      { commercialMode: "both" },
      { orderBy: "position" },
      { pageSize: "1000" },
    ]) {
      expect(saleLocationsValidator.validateList(query).success).toBe(false)
    }
  })
})

describe("validateClientId", () => {
  test("retire les espaces autour de l'identifiant", () => {
    expect(saleLocationsValidator.validateClientId("  client-id ").data).toBe(
      "client-id"
    )
  })

  test("refuse un identifiant vide ou qui n'est pas du texte", () => {
    for (const value of ["", "   ", undefined, null, 12]) {
      const result = saleLocationsValidator.validateClientId(value)
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe("Client introuvable.")
    }
  })
})

describe("validateDeleteMany", () => {
  test("retire les doublons", () => {
    expect(
      saleLocationsValidator.validateDeleteMany({ ids: ["a", "b", "a"] }).data
    ).toEqual({ ids: ["a", "b"] })
  })

  test("refuse une sélection vide ou de plus de 100 identifiants", () => {
    expect(saleLocationsValidator.validateDeleteMany({ ids: [] }).success).toBe(
      false
    )
    expect(
      saleLocationsValidator.validateDeleteMany({
        ids: Array.from({ length: 101 }, (_, i) => `id-${i}`),
      }).success
    ).toBe(false)
  })
})
