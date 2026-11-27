// @vitest-environment node
import { describe, expect, test } from "vitest"

import { editTransactionFormSchema, TransactionTaxSchema } from "../dto/schema"
import { transactionsValidator } from "../dto/validator"

const valid = {
  clientId: "client-id",
  propertyId: "property-id",
  transactionTypeId: "type-id",
  keyCount: 2,
  keyNumber: "5049",
}

describe("validateCreate", () => {
  test("accepte le minimum : défauts « En cours » et aucune taxe, ni prix négocié ni facture", () => {
    const result = transactionsValidator.validateCreate(valid)
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      ...valid,
      taxIds: [],
      status: "ongoing",
    })
  })

  test("garde le prix négocié, les taxes (sans doublon, dans l'ordre), le statut et la facture rognée", () => {
    const result = transactionsValidator.validateCreate({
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
      transactionsValidator.validateCreate({ ...valid, [field]: value }).error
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
      "investigation",
      "missing",
      "deceased",
    ]) {
      expect(
        transactionsValidator.validateCreate({ ...valid, status }).data?.status
      ).toBe(status)
    }
    for (const status of ["", "En cours", "ONGOING", null]) {
      expect(
        transactionsValidator.validateCreate({ ...valid, status }).success
      ).toBe(false)
    }
  })

  test("le nombre de clés est un entier de 1 à 99", () => {
    for (const keyCount of [1, 2, 99]) {
      expect(
        transactionsValidator.validateCreate({ ...valid, keyCount }).success
      ).toBe(true)
    }
    for (const keyCount of [undefined, null, "2", 0, -1, 1.5, 100, NaN]) {
      expect(
        transactionsValidator.validateCreate({ ...valid, keyCount }).success
      ).toBe(false)
    }
  })

  test("le numéro de clé est obligatoire et de 50 caractères au plus", () => {
    for (const keyNumber of [undefined, "", "   ", "a".repeat(51)]) {
      expect(
        transactionsValidator.validateCreate({ ...valid, keyNumber }).success
      ).toBe(false)
    }
    expect(
      transactionsValidator.validateCreate({
        ...valid,
        keyNumber: "a".repeat(50),
      }).success
    ).toBe(true)
    expect(
      transactionsValidator.validateCreate({ ...valid, keyNumber: "" }).error
        ?.issues[0].message
    ).toBe("Saisissez le numéro de la clé.")
  })

  test("le prix négocié est un entier d'au moins 1 $", () => {
    for (const basePrice of [1, 60, 2_000_000_000]) {
      expect(
        transactionsValidator.validateCreate({ ...valid, basePrice }).success
      ).toBe(true)
    }
    for (const basePrice of [0, -5, 60.5, "60", NaN, 2_000_000_001]) {
      expect(
        transactionsValidator.validateCreate({ ...valid, basePrice }).success
      ).toBe(false)
    }
  })

  test("refuse trop de taxes, une taxe vide, ou ce qui n'est pas une liste", () => {
    expect(
      transactionsValidator.validateCreate({
        ...valid,
        taxIds: Array.from({ length: 21 }, (_, i) => `tax-${i}`),
      }).success
    ).toBe(false)
    for (const taxIds of [[""], ["  "], "tax-1", null]) {
      expect(
        transactionsValidator.validateCreate({ ...valid, taxIds }).success
      ).toBe(false)
    }
  })

  test("la facture est facultative : vide ou absente passe, trop longue non", () => {
    for (const invoiceNumber of [undefined, null, "", "F-1"]) {
      expect(
        transactionsValidator.validateCreate({ ...valid, invoiceNumber })
          .success
      ).toBe(true)
    }
    expect(
      transactionsValidator.validateCreate({
        ...valid,
        invoiceNumber: "a".repeat(51),
      }).success
    ).toBe(false)
  })

  test("ne garde ni le vendeur, ni le total, ni la marge, ni le taux : ils ne viennent jamais du corps", () => {
    const result = transactionsValidator.validateCreate({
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
      transactionsValidator.validateUpdate({ status: "investigation" }).data
    ).toEqual({ status: "investigation" })
    expect(transactionsValidator.validateUpdate({ keyCount: 3 }).data).toEqual({
      keyCount: 3,
    })
    expect(
      transactionsValidator.validateUpdate({ keyNumber: " 77 " }).data
    ).toEqual({ keyNumber: "77" })
  })

  test("la facture peut s'effacer (null ou vide), l'omettre la laisse", () => {
    expect(
      transactionsValidator.validateUpdate({ invoiceNumber: null }).data
    ).toEqual({ invoiceNumber: null })
    expect(
      transactionsValidator.validateUpdate({ invoiceNumber: "  " }).data
    ).toEqual({ invoiceNumber: "" })
  })

  test("refuse une modification vide", () => {
    const result = transactionsValidator.validateUpdate({})
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Aucune modification à enregistrer."
    )
  })

  test("le client, le bien, le type, le prix et les taxes se corrigent", () => {
    const result = transactionsValidator.validateUpdate({
      clientId: " c2 ",
      propertyId: "p2",
      transactionTypeId: "t2",
      basePrice: 90,
      taxIds: ["tax-1", "tax-1"],
      keptTaxes: [{ name: "Piscine", value: 50 }],
    })
    expect(result.data).toEqual({
      clientId: "c2",
      propertyId: "p2",
      transactionTypeId: "t2",
      basePrice: 90,
      taxIds: ["tax-1"],
      keptTaxes: [{ name: "Piscine", type: "percent", value: 50 }],
    })
  })

  test("le total, la marge, les taux et le vendeur ne se saisissent pas : ignorés", () => {
    const refused = {
      total: 1,
      margin: { name: "Gratuit", value: 100, operator: "decrease" },
      taxes: [],
      sellerId: "autre",
    }
    expect(
      transactionsValidator.validateUpdate({
        ...refused,
        status: "terminated",
      }).data
    ).toEqual({ status: "terminated" })
    expect(transactionsValidator.validateUpdate(refused).success).toBe(false)
  })

  test("refuse un client, un bien ou un type vides, et un prix sous 1 $", () => {
    for (const change of [
      { clientId: "" },
      { propertyId: " " },
      { transactionTypeId: "" },
      { basePrice: 0 },
      { basePrice: 1.5 },
      { taxIds: [""] },
    ]) {
      expect(transactionsValidator.validateUpdate(change).success).toBe(false)
    }
  })

  test("refuse un statut inconnu, un nombre de clés invalide ou un numéro vide", () => {
    for (const change of [
      { status: "En cours" },
      { keyCount: 0 },
      { keyCount: 1.5 },
      { keyNumber: " " },
    ]) {
      expect(transactionsValidator.validateUpdate(change).success).toBe(false)
    }
  })
})

describe("editTransactionFormSchema", () => {
  const values = {
    clientId: "c1",
    propertyId: "p1",
    transactionTypeId: "t1",
    keyCount: 1,
    keyNumber: "12",
  }

  test("garde le prix à 0 $ d'une transaction reprise tant qu'on n'y touche pas", () => {
    for (const basePrice of [0, 5]) {
      expect(
        editTransactionFormSchema(0).safeParse({ ...values, basePrice }).success
      ).toBe(true)
    }
  })

  test("refuse 0 $ saisi sur une transaction qui avait un prix", () => {
    const result = editTransactionFormSchema(60).safeParse({
      ...values,
      basePrice: 0,
    })
    expect(result.error?.issues[0].message).toBe(
      "Le prix de base doit être d'au moins 1 $."
    )
  })
})

describe("validateList", () => {
  test("sans paramètre : défauts de pagination et tri par date décroissante", () => {
    expect(transactionsValidator.validateList({}).data).toEqual({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
  })

  test("lit les nombres écrits en texte (query string) et chaque colonne de tri", () => {
    expect(
      transactionsValidator.validateList({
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
      expect(transactionsValidator.validateList({ orderBy }).success).toBe(true)
    }
  })

  test("les filtres sont facultatifs et se lisent tels quels", () => {
    expect(
      transactionsValidator.validateList({
        commercialMode: "sale",
        categoryId: "cat",
        propertyTypeId: "type",
        clientId: "c",
        propertyId: "p",
        sellerId: "s",
      }).data
    ).toMatchObject({
      commercialMode: "sale",
      categoryId: "cat",
      propertyTypeId: "type",
      clientId: "c",
      propertyId: "p",
      sellerId: "s",
    })
    for (const filter of ["statuses", "transactionTypeIds", "zoneIds"]) {
      expect(transactionsValidator.validateList({}).data).not.toHaveProperty(
        filter
      )
    }
  })

  test("le filtre par statuts : une liste de statuts connus, en tableau ou séparée par des virgules, jamais vide", () => {
    expect(
      transactionsValidator.validateList({ statuses: " ongoing " }).data
    ).toMatchObject({ statuses: ["ongoing"] })
    expect(
      transactionsValidator.validateList({
        statuses: "ongoing,terminated,ongoing",
      }).data
    ).toMatchObject({ statuses: ["ongoing", "terminated"] })
    expect(
      transactionsValidator.validateList({
        statuses: ["missing", "investigation"],
      }).data
    ).toMatchObject({ statuses: ["missing", "investigation"] })
    for (const statuses of [" ", "ongoing,En cours", ["ONGOING"], []]) {
      const result = transactionsValidator.validateList({ statuses })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe("Statut invalide.")
    }
  })

  test("le filtre par types de transaction : une liste, en tableau ou séparée par des virgules, jamais vide", () => {
    expect(
      transactionsValidator.validateList({ transactionTypeIds: " t1 " }).data
    ).toMatchObject({ transactionTypeIds: ["t1"] })
    expect(
      transactionsValidator.validateList({ transactionTypeIds: "t1,t2,t1" })
        .data
    ).toMatchObject({ transactionTypeIds: ["t1", "t2"] })
    expect(
      transactionsValidator.validateList({ transactionTypeIds: ["t1", "t2"] })
        .data
    ).toMatchObject({ transactionTypeIds: ["t1", "t2"] })
    const empty = transactionsValidator.validateList({
      transactionTypeIds: " ",
    })
    expect(empty.success).toBe(false)
    expect(empty.error?.issues[0].message).toBe("Type de transaction invalide.")
  })

  test("le filtre par secteurs (les zones de la marge) : une liste, en tableau ou séparée par des virgules, jamais vide", () => {
    expect(
      transactionsValidator.validateList({ zoneIds: " zone-nord " }).data
    ).toMatchObject({ zoneIds: ["zone-nord"] })
    expect(
      transactionsValidator.validateList({ zoneIds: "a,b,a" }).data
    ).toMatchObject({ zoneIds: ["a", "b"] })
    expect(
      transactionsValidator.validateList({ zoneIds: ["a", "b"] }).data
    ).toMatchObject({ zoneIds: ["a", "b"] })
    // `none` (« Sans secteur », comme la liste des marges) se mêle aux identifiants.
    expect(
      transactionsValidator.validateList({ zoneIds: "a,none" }).data
    ).toMatchObject({ zoneIds: ["a", "none"] })
    const empty = transactionsValidator.validateList({ zoneIds: " " })
    expect(empty.success).toBe(false)
    expect(empty.error?.issues[0].message).toBe("Secteur invalide.")
    expect(transactionsValidator.validateList({}).data).not.toHaveProperty(
      "zoneIds"
    )
  })

  test("refuse un statut ou un mode inconnu, une colonne de tri inconnue ou une page trop grande", () => {
    for (const query of [
      { statuses: "En cours" },
      { commercialMode: "both" },
      { orderBy: "position" },
      { pageSize: "1000" },
    ]) {
      expect(transactionsValidator.validateList(query).success).toBe(false)
    }
  })
})

describe("validateClientId", () => {
  test("retire les espaces autour de l'identifiant", () => {
    expect(transactionsValidator.validateClientId("  client-id ").data).toBe(
      "client-id"
    )
  })

  test("refuse un identifiant vide ou qui n'est pas du texte", () => {
    for (const value of ["", "   ", undefined, null, 12]) {
      const result = transactionsValidator.validateClientId(value)
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe("Client introuvable.")
    }
  })
})

describe("validateDeleteMany", () => {
  test("retire les doublons", () => {
    expect(
      transactionsValidator.validateDeleteMany({ ids: ["a", "b", "a"] }).data
    ).toEqual({ ids: ["a", "b"] })
  })

  test("refuse une sélection vide ou de plus de 100 identifiants", () => {
    expect(transactionsValidator.validateDeleteMany({ ids: [] }).success).toBe(
      false
    )
    expect(
      transactionsValidator.validateDeleteMany({
        ids: Array.from({ length: 101 }, (_, i) => `id-${i}`),
      }).success
    ).toBe(false)
  })
})

describe("validateSetStatusMany", () => {
  test("accepte des identifiants (sans doublon) et un statut connu", () => {
    const result = transactionsValidator.validateSetStatusMany({
      ids: ["a", " b ", "a"],
      status: "deceased",
    })
    expect(result.data).toEqual({ ids: ["a", "b"], status: "deceased" })
  })

  test("refuse une sélection vide et un statut inconnu, avec leur message", () => {
    const result = transactionsValidator.validateSetStatusMany({
      ids: [],
      status: "search",
    })
    expect(result.error?.issues.map(({ message }) => message)).toEqual([
      "Sélectionnez au moins une location ou vente.",
      "Statut invalide.",
    ])
  })
})

describe("TransactionTaxSchema (la taxe figée dans une transaction)", () => {
  test("garde le nom, le type et la valeur", () => {
    expect(
      TransactionTaxSchema.parse({
        name: "Frais de dossier",
        type: "fixed",
        value: 500,
      })
    ).toEqual({ name: "Frais de dossier", type: "fixed", value: 500 })
    expect(
      TransactionTaxSchema.parse({
        name: "Taxe de vente",
        type: "percent",
        value: 7,
      }).type
    ).toBe("percent")
  })

  test("sans type (une ligne d'avant les types de taxe) : un pourcentage", () => {
    expect(
      TransactionTaxSchema.parse({ name: "Taxe de vente", value: 7 })
    ).toEqual({ name: "Taxe de vente", type: "percent", value: 7 })
  })

  test("refuse un type inconnu et une valeur décimale", () => {
    expect(
      TransactionTaxSchema.safeParse({ name: "x", type: "fixe", value: 1 })
        .success
    ).toBe(false)
    expect(
      TransactionTaxSchema.safeParse({ name: "x", type: "fixed", value: 1.5 })
        .success
    ).toBe(false)
  })
})
