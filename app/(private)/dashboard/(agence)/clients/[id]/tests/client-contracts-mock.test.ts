import { beforeEach, describe, expect, test } from "vitest"

import { ValidationError } from "@/lib/errors"
import { formatPrice } from "@/lib/property-format"

import { mockTypeId } from "../../../../(entreprise)/properties/mocks/property-options.mock"
import { ClientsMock } from "../../mocks/clients.mock"
import { ClientContractsMock } from "../mocks/client-contracts.mock"
import {
  isContractMode,
  splitContractKind,
  toContractDate,
  toContractMeta,
  toContractRefs,
} from "../services/client-contracts.utils"

const DRAKE = "mock-client-001"
// Les rangs des types de bien du mock des options (`PropertyOptionsMock`).
const APPARTEMENT = mockTypeId(0)
const PRESTIGE_SUD = mockTypeId(5)
const BUREAU = mockTypeId(9)

beforeEach(() => {
  ClientsMock.reset()
})

async function idOf(search: string) {
  const { items } = await ClientsMock.list({ search, pageSize: 5 })
  return items[0]
}

const names = (items: { property: { name: string } }[]) =>
  items.map((contract) => contract.property.name)

describe("ClientContractsMock", () => {
  test("la fiche d'un client compte autant de contrats que sa carte dans la liste", async () => {
    const { items } = await ClientsMock.list({ pageSize: 60 })
    for (const client of items) {
      const [all, rentals, sales] = await Promise.all([
        ClientContractsMock.list(client.id, { pageSize: 100 }),
        ClientContractsMock.list(client.id, {
          commercialMode: "rental",
          pageSize: 100,
        }),
        ClientContractsMock.list(client.id, {
          commercialMode: "sale",
          pageSize: 100,
        }),
      ])
      expect(all.total).toBe(client.contractCount)
      expect(rentals.total + sales.total).toBe(client.contractCount)
    }
  })

  test("le premier client reprend la maquette : trois locations, la plus récente d'abord", async () => {
    const page = await ClientContractsMock.list(DRAKE, {
      commercialMode: "rental",
    })

    expect(page.total).toBe(3)
    expect(names(page.items)).toEqual([
      "Appart Moyen - Appart Moyen Vide",
      "Villa Solaire - Suite Ouest",
      "Duplex Riverside",
    ])
    const [first] = page.items
    expect(first).toMatchObject({
      commercialMode: "rental",
      status: "ongoing",
      property: { type: "Appartement", category: "Appartement" },
      seller: { firstName: "Yetzin", lastName: "Solis" },
      margin: { name: "Location LS" },
      total: 40,
      invoiceNumber: null,
    })
    expect(toContractDate(first.createdAt)).toBe("19-09-2026 à 02:18")
    // Du plus récent au plus ancien.
    const times = page.items.map((c) => c.createdAt.getTime())
    expect(times).toEqual([...times].sort((a, b) => b - a))
  })

  test("chaque contrat porte le résumé du client de la fiche", async () => {
    const page = await ClientContractsMock.list(DRAKE, {})
    for (const contract of page.items) {
      expect(contract.client).toEqual({
        id: DRAKE,
        firstName: "Malick",
        lastName: "Drake",
        phone: "555-0064",
      })
    }
  })

  test("un client de moins de quatre contrats n'a pas de vente ; au-delà, une sur quatre", async () => {
    expect(
      (await ClientContractsMock.list(DRAKE, { commercialMode: "sale" })).total
    ).toBe(0)

    const makua = await idOf("makua")
    expect(makua.contractCount).toBe(4)
    const sales = await ClientContractsMock.list(makua.id, {
      commercialMode: "sale",
    })
    expect(sales.total).toBe(1)
    expect(sales.items[0]).toMatchObject({
      commercialMode: "sale",
      margin: { name: "Ventes LS" },
    })
  })

  test("le type de bien filtre : Drake a deux appartements et un prestige", async () => {
    const appartements = await ClientContractsMock.list(DRAKE, {
      propertyTypeId: APPARTEMENT,
    })
    expect(names(appartements.items)).toEqual([
      "Appart Moyen - Appart Moyen Vide",
      "Duplex Riverside",
    ])
    expect(appartements.items.map((c) => c.property.type)).toEqual([
      "Appartement",
      "Appartement",
    ])

    const prestige = await ClientContractsMock.list(DRAKE, {
      propertyTypeId: PRESTIGE_SUD,
    })
    expect(names(prestige.items)).toEqual(["Villa Solaire - Suite Ouest"])
    expect(prestige.items[0].property.type).toBe("Prestige Sud")

    // Un type de bien que le client n'a jamais loué ni acheté : une page vide.
    expect(
      (await ClientContractsMock.list(DRAKE, { propertyTypeId: BUREAU })).total
    ).toBe(0)
  })

  test("le mode et le type de bien se combinent", async () => {
    const makua = await idOf("makua")
    const page = await ClientContractsMock.list(makua.id, {
      commercialMode: "sale",
      propertyTypeId: mockTypeId(6), // Prestige Nord
    })
    expect(page.total).toBe(1)
    expect(page.items[0].property.type).toBe("Prestige Nord")

    expect(
      (
        await ClientContractsMock.list(makua.id, {
          commercialMode: "sale",
          propertyTypeId: APPARTEMENT,
        })
      ).total
    ).toBe(0)
  })

  test("le tri porte sur la date : décroissant par défaut, croissant sur demande", async () => {
    const desc = await ClientContractsMock.list(DRAKE, {})
    const asc = await ClientContractsMock.list(DRAKE, { orderDirection: "asc" })

    expect(names(desc.items)).toEqual([
      "Appart Moyen - Appart Moyen Vide",
      "Villa Solaire - Suite Ouest",
      "Duplex Riverside",
    ])
    expect(asc.items.map((c) => c.id)).toEqual(
      desc.items.map((c) => c.id).reverse()
    )
  })

  test("le statut filtre : Makua a un contrat « Décès », Drake n'en a aucun", async () => {
    const makua = await idOf("makua")
    const deceased = await ClientContractsMock.list(makua.id, {
      statuses: "deceased",
    })
    expect(deceased.total).toBe(1)
    expect(deceased.items[0].status).toBe("deceased")

    const terminated = await ClientContractsMock.list(DRAKE, {
      statuses: "terminated",
    })
    expect(names(terminated.items)).toEqual(["Villa Solaire - Suite Ouest"])
    expect(
      (await ClientContractsMock.list(DRAKE, { statuses: "deceased" })).total
    ).toBe(0)
  })

  test("les données sont les mêmes à chaque appel (aucun hasard)", async () => {
    const [a, b] = await Promise.all([
      ClientContractsMock.list(DRAKE, { commercialMode: "rental" }),
      ClientContractsMock.list(DRAKE, { commercialMode: "rental" }),
    ])
    expect(a).toEqual(b)
  })

  test("la recherche porte sur le bien et le vendeur, sans casse ni accent", async () => {
    const byProperty = await ClientContractsMock.list(DRAKE, {
      search: "VILLA",
    })
    expect(names(byProperty.items)).toEqual(["Villa Solaire - Suite Ouest"])

    const bySeller = await ClientContractsMock.list(DRAKE, { search: "owen" })
    expect(bySeller.items.map((c) => c.seller.lastName)).toEqual(["Blake"])

    // Chaque mot doit se retrouver, dans n'importe quel ordre.
    const both = await ClientContractsMock.list(DRAKE, {
      search: "solis appart",
    })
    expect(both.total).toBe(1)

    const none = await ClientContractsMock.list(DRAKE, { search: "zzz" })
    expect(none).toMatchObject({ items: [], total: 0 })
  })

  test("pagine : total global, taille de page, page au-delà de la dernière vide", async () => {
    const page1 = await ClientContractsMock.list(DRAKE, { pageSize: 2 })
    expect(page1).toMatchObject({
      total: 3,
      page: 1,
      pageSize: 2,
      pageCount: 2,
    })
    expect(page1.items).toHaveLength(2)

    const page2 = await ClientContractsMock.list(DRAKE, {
      pageSize: 2,
      page: 2,
    })
    expect(page2.items).toHaveLength(1)

    const beyond = await ClientContractsMock.list(DRAKE, {
      pageSize: 2,
      page: 9,
    })
    expect(beyond.items).toEqual([])
  })

  test("une page de taille 1 rend le nombre de contrats dans total", async () => {
    const makua = await idOf("makua")
    const page = await ClientContractsMock.list(makua.id, { pageSize: 1 })
    expect(page).toMatchObject({ total: 4, pageCount: 4 })
    expect(page.items).toHaveLength(1)
  })

  test("un client que le mock ne connaît pas (créé sur l'API réelle) n'a aucun contrat", async () => {
    const page = await ClientContractsMock.list(
      "0b6f2d3e-7c41-4a5b-9d8e-123456789abc",
      {}
    )
    expect(page).toMatchObject({ items: [], total: 0, pageCount: 0 })
  })

  test("ValidationError sur un statut ou un mode inconnu, comme l'API", async () => {
    await expect(
      ClientContractsMock.list(DRAKE, { statuses: "En cours" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      ClientContractsMock.list(DRAKE, { commercialMode: "both" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
  })
})

describe("formateurs de contrat", () => {
  test("toContractDate : jour-mois-année et heure, zéros devant", () => {
    expect(toContractDate(new Date(2026, 0, 5, 9, 3))).toBe(
      "05-01-2026 à 09:03"
    )
    expect(toContractDate(new Date(2026, 8, 19, 2, 18))).toBe(
      "19-09-2026 à 02:18"
    )
  })

  test("toContractMeta : « Prénom Nom » du vendeur et le type de transaction", () => {
    const seller = { id: "s", firstName: "Yetzin", lastName: "Solis" }
    expect(
      toContractMeta({
        seller,
        margin: { name: "Location LS", value: 10, operator: "increase" },
      })
    ).toBe("Yetzin Solis • Location LS")
    expect(
      toContractMeta({
        seller: { id: "s", firstName: "Priya", lastName: "Shah" },
        margin: { name: "Ventes LS", value: 0, operator: "increase" },
      })
    ).toBe("Priya Shah • Ventes LS")
  })

  test("toContractRefs : le nombre de clés, le numéro et la facture, un tiret sans facture", () => {
    expect(
      toContractRefs({ keyCount: 1, keyNumber: "4598", invoiceNumber: null })
    ).toBe("1 clé · n° 4598 · Facture —")
    expect(
      toContractRefs({
        keyCount: 2,
        keyNumber: "7712",
        invoiceNumber: "INV-0231",
      })
    ).toBe("2 clés · n° 7712 · Facture INV-0231")
  })

  test("le montant s'écrit en dollars, milliers séparés : « $1 250 »", () => {
    expect(formatPrice(40)).toBe("$40")
    // Espace insécable fine ou insécable selon la version d'ICU : on ne compare que le signe et les chiffres.
    expect(formatPrice(1250).replace(/\s/g, "")).toBe("$1250")
  })
})

describe("splitContractKind : le menu « Type de contrat » devient le filtre de l'API", () => {
  test("rien : aucun filtre", () => {
    expect(splitContractKind(null)).toEqual({})
    expect(splitContractKind(undefined)).toEqual({})
    expect(splitContractKind("")).toEqual({})
  })

  test("`rental` et `sale` filtrent par mode de commercialisation", () => {
    expect(splitContractKind("rental")).toEqual({ commercialMode: "rental" })
    expect(splitContractKind("sale")).toEqual({ commercialMode: "sale" })
  })

  test("toute autre valeur est l'identifiant d'un type de bien", () => {
    expect(splitContractKind(PRESTIGE_SUD)).toEqual({
      propertyTypeId: PRESTIGE_SUD,
    })
    // Un type nommé comme un mode ne s'y confond pas : seul l'identifiant est lu.
    expect(splitContractKind("Rental")).toEqual({ propertyTypeId: "Rental" })
  })

  test("isContractMode", () => {
    expect(isContractMode("rental")).toBe(true)
    expect(isContractMode("sale")).toBe(true)
    expect(isContractMode(PRESTIGE_SUD)).toBe(false)
  })
})
