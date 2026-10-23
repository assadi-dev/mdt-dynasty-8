import { beforeEach, describe, expect, test } from "vitest"

import { ClientsMock } from "../../mocks/clients.mock"
import { ClientContractsMock } from "../mocks/client-contracts.mock"
import {
  toContractAmount,
  toContractDate,
  toContractMeta,
  toContractRefs,
} from "../services/client-contracts.utils"

const DRAKE = "mock-client-001"

beforeEach(() => {
  ClientsMock.reset()
})

async function idOf(search: string) {
  const { items } = await ClientsMock.list({ search, pageSize: 5 })
  return items[0]
}

describe("ClientContractsMock", () => {
  test("la fiche d'un client compte autant de contrats que sa carte dans la liste", async () => {
    const { items } = await ClientsMock.list({ pageSize: 60 })
    for (const client of items) {
      const [all, locations, sales, prestiges] = await Promise.all([
        ClientContractsMock.list(client.id, { pageSize: 100 }),
        ClientContractsMock.list(client.id, {
          kind: "location",
          pageSize: 100,
        }),
        ClientContractsMock.list(client.id, { kind: "sale", pageSize: 100 }),
        ClientContractsMock.list(client.id, {
          kind: "prestige",
          pageSize: 100,
        }),
      ])
      expect(all.total).toBe(client.contractCount)
      expect(locations.total + sales.total + prestiges.total).toBe(
        client.contractCount
      )
    }
  })

  test("le premier client reprend la maquette : trois locations, la plus récente d'abord", async () => {
    const page = await ClientContractsMock.list(DRAKE, { kind: "location" })

    expect(page.total).toBe(3)
    expect(page.items.map((c) => c.propertyName)).toEqual([
      "Appart Moyen - Appart Moyen Vide",
      "Villa Solaire - Suite Ouest",
      "Duplex Riverside",
    ])
    const [first] = page.items
    expect(first).toMatchObject({
      kind: "location",
      status: "inProgress",
      propertyCategory: "apartment",
      agentName: "Yetzin Solis",
      amount: 40,
      invoiceRef: null,
    })
    expect(toContractDate(first.date)).toBe("19-09-2026 à 02:18")
    // Du plus récent au plus ancien.
    const times = page.items.map((c) => c.date.getTime())
    expect(times).toEqual([...times].sort((a, b) => b - a))
  })

  test("un client de moins de quatre contrats n'a pas de vente ; au-delà, une sur quatre", async () => {
    expect(
      (await ClientContractsMock.list(DRAKE, { kind: "sale" })).total
    ).toBe(0)

    const makua = await idOf("makua")
    expect(makua.contractCount).toBe(4)
    const sales = await ClientContractsMock.list(makua.id, { kind: "sale" })
    expect(sales.total).toBe(1)
    expect(sales.items[0].kind).toBe("sale")
  })

  test("sans type : tous les contrats ; le cinquième est un contrat prestige", async () => {
    const bernard = await idOf("bernard")
    expect(bernard.contractCount).toBe(5)

    const all = await ClientContractsMock.list(bernard.id, {})
    expect(all.total).toBe(5)
    expect(new Set(all.items.map((c) => c.kind))).toEqual(
      new Set(["location", "sale", "prestige"])
    )

    const prestiges = await ClientContractsMock.list(bernard.id, {
      kind: "prestige",
    })
    expect(prestiges.total).toBe(1)
    expect(prestiges.items[0].kind).toBe("prestige")
  })

  test("le tri porte sur la date : décroissant par défaut, croissant sur demande", async () => {
    const desc = await ClientContractsMock.list(DRAKE, {})
    const asc = await ClientContractsMock.list(DRAKE, { orderDirection: "asc" })

    expect(desc.items.map((c) => c.propertyName)).toEqual([
      "Appart Moyen - Appart Moyen Vide",
      "Villa Solaire - Suite Ouest",
      "Duplex Riverside",
    ])
    expect(asc.items.map((c) => c.id)).toEqual(
      desc.items.map((c) => c.id).reverse()
    )
  })

  test("le statut filtre : Makua a un contrat annulé, Drake n'en a aucun", async () => {
    const makua = await idOf("makua")
    const cancelled = await ClientContractsMock.list(makua.id, {
      status: "cancelled",
    })
    expect(cancelled.total).toBe(1)
    expect(cancelled.items[0].status).toBe("cancelled")

    const done = await ClientContractsMock.list(DRAKE, { status: "done" })
    expect(done.items.map((c) => c.propertyName)).toEqual([
      "Villa Solaire - Suite Ouest",
    ])
    expect(
      (await ClientContractsMock.list(DRAKE, { status: "cancelled" })).total
    ).toBe(0)
  })

  test("les données sont les mêmes à chaque appel (aucun hasard)", async () => {
    const [a, b] = await Promise.all([
      ClientContractsMock.list(DRAKE, { kind: "location" }),
      ClientContractsMock.list(DRAKE, { kind: "location" }),
    ])
    expect(a).toEqual(b)
  })

  test("la recherche porte sur le bien et l'employé, sans casse ni accent", async () => {
    const byProperty = await ClientContractsMock.list(DRAKE, {
      kind: "location",
      search: "VILLA",
    })
    expect(byProperty.items.map((c) => c.propertyName)).toEqual([
      "Villa Solaire - Suite Ouest",
    ])

    const byAgent = await ClientContractsMock.list(DRAKE, {
      kind: "location",
      search: "owen",
    })
    expect(byAgent.items.map((c) => c.agentName)).toEqual(["Owen Blake"])

    // Chaque mot doit se retrouver, dans n'importe quel ordre.
    const both = await ClientContractsMock.list(DRAKE, {
      kind: "location",
      search: "solis appart",
    })
    expect(both.total).toBe(1)

    const none = await ClientContractsMock.list(DRAKE, {
      kind: "location",
      search: "zzz",
    })
    expect(none).toMatchObject({ items: [], total: 0 })
  })

  test("pagine : total global, taille de page, page au-delà de la dernière vide", async () => {
    const page1 = await ClientContractsMock.list(DRAKE, {
      kind: "location",
      pageSize: 2,
    })
    expect(page1).toMatchObject({
      total: 3,
      page: 1,
      pageSize: 2,
      pageCount: 2,
    })
    expect(page1.items).toHaveLength(2)

    const page2 = await ClientContractsMock.list(DRAKE, {
      kind: "location",
      pageSize: 2,
      page: 2,
    })
    expect(page2.items).toHaveLength(1)

    const beyond = await ClientContractsMock.list(DRAKE, {
      kind: "location",
      pageSize: 2,
      page: 9,
    })
    expect(beyond.items).toEqual([])
  })

  test("un client que le mock ne connaît pas (créé sur l'API réelle) n'a aucun contrat", async () => {
    const page = await ClientContractsMock.list(
      "0b6f2d3e-7c41-4a5b-9d8e-123456789abc",
      {}
    )
    expect(page).toMatchObject({ items: [], total: 0, pageCount: 0 })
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

  test("toContractMeta : l'employé et le type de contrat", () => {
    expect(
      toContractMeta({ agentName: "Yetzin Solis", kind: "location" })
    ).toBe("Yetzin Solis • Location LS")
    expect(toContractMeta({ agentName: "Priya Shah", kind: "sale" })).toBe(
      "Priya Shah • Vente"
    )
    expect(toContractMeta({ agentName: "Owen Blake", kind: "prestige" })).toBe(
      "Owen Blake • Prestige"
    )
  })

  test("toContractRefs : la clé et la facture, un tiret sans facture", () => {
    expect(toContractRefs({ keyNumber: "4598", invoiceRef: null })).toBe(
      "Clé 4598 · Facture —"
    )
    expect(toContractRefs({ keyNumber: "7712", invoiceRef: "INV-0231" })).toBe(
      "Clé 7712 · Facture INV-0231"
    )
  })

  test("toContractAmount : milliers à la française, sans devise", () => {
    expect(toContractAmount(40)).toBe("40")
    // Espace insécable fine ou insécable selon la version d'ICU : on ne compare que les chiffres.
    expect(toContractAmount(1250).replace(/\s/g, "")).toBe("1250")
  })
})
