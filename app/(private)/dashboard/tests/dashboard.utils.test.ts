import { describe, expect, test } from "vitest"

import {
  formatDayLabel,
  formatDollars,
  formatRate,
  formatShare,
  formatShortDate,
  formatSignedDollars,
  formatTransactionDate,
  pluralize,
  toIsoWeek,
  toShares,
  toZoneRevenue,
} from "../services/dashboard.utils"

// Intl sépare les milliers par une espace insécable fine : on compare sans elle.
const plain = (text: string) => text.replace(/[\u202f\u00a0]/g, " ")

describe("formatage du tableau de bord", () => {
  test("montants en dollars, le symbole après", () => {
    expect(plain(formatDollars(1_125_257))).toBe("1 125 257$")
    expect(plain(formatSignedDollars(16_191))).toBe("+16 191$")
    expect(plain(formatSignedDollars(-2_300))).toBe("-2 300$")
    expect(plain(formatSignedDollars(0))).toBe("0$")
  })

  test("évolutions signées et parts", () => {
    expect(plain(formatRate(0.0144))).toBe("+1,44 %")
    expect(plain(formatRate(-0.005))).toBe("-0,50 %")
    expect(plain(formatRate(0))).toBe("0,00 %")
    expect(plain(formatShare(0.81))).toBe("81 %")
  })

  test("dates de la maquette", () => {
    expect(formatShortDate("2026-09-14")).toBe("14/09/2026")
    expect(formatDayLabel(new Date(2026, 8, 19, 11, 14))).toBe(
      "Sam 19 sept 2026"
    )
  })

  test("numéro de semaine ISO", () => {
    expect(toIsoWeek(new Date(2026, 8, 19))).toBe(38)
    // Le 1er janvier 2027 (vendredi) appartient à la semaine 53 de 2026.
    expect(toIsoWeek(new Date(2027, 0, 1))).toBe(53)
    expect(toIsoWeek(new Date(2027, 0, 4))).toBe(1)
  })

  test("parts : fraction du total, 0 quand rien n'a été rapporté", () => {
    expect(
      toShares([
        { key: "a", amount: 81 },
        { key: "b", amount: 19 },
      ]).map((item) => item.share)
    ).toEqual([0.81, 0.19])
    expect(toShares([{ key: "a", amount: 0 }])[0].share).toBe(0)
  })
})

describe("dates et pluriels des cartes", () => {
  test("la date d'une opération : jour-mois-année, « à », heure et minute, à l'heure du lecteur", () => {
    expect(formatTransactionDate(new Date(2026, 8, 19, 1, 42))).toBe(
      "19-09-2026 à 01:42"
    )
    expect(formatTransactionDate(new Date(2026, 0, 5, 23, 5))).toBe(
      "05-01-2026 à 23:05"
    )
  })

  test("zéro et un restent au singulier, le pluriel commence à deux", () => {
    const vente = { one: "vente", other: "ventes" }

    expect(pluralize(0, vente)).toBe("vente")
    expect(pluralize(1, vente)).toBe("vente")
    expect(pluralize(2, vente)).toBe("ventes")
    expect(pluralize(15, { one: "location", other: "locations" })).toBe(
      "locations"
    )
  })
})

describe("toZoneRevenue : les secteurs de la carte du CA par secteur", () => {
  const ZONES = [
    { zoneId: "nord", name: "Nord", amount: 600 },
    { zoneId: "sud", name: "Sud", amount: 300 },
    { zoneId: "est", name: "Est", amount: 100 },
    { zoneId: "ouest", name: "Ouest", amount: 0 },
  ]

  test("aucun choix : tous les secteurs, dans l'ordre reçu, avec leur part", () => {
    const { items, leaderId, isEmpty } = toZoneRevenue(ZONES, [])

    expect(items.map((zone) => zone.zoneId)).toEqual([
      "nord",
      "sud",
      "est",
      "ouest",
    ])
    expect(items.map((zone) => zone.share)).toEqual([0.6, 0.3, 0.1, 0])
    expect(leaderId).toBe("nord")
    expect(isEmpty).toBe(false)
  })

  test("des secteurs choisis : eux seuls, avec la part qu'ils ont dans le CA de tous", () => {
    const { items, leaderId } = toZoneRevenue(ZONES, ["sud", "est"])

    expect(items.map((zone) => zone.zoneId)).toEqual(["sud", "est"])
    expect(items.map((zone) => zone.share)).toEqual([0.3, 0.1])
    // Le secteur en tête est celui des secteurs affichés, pas du CA entier.
    expect(leaderId).toBe("sud")
  })

  test("un choix qui ne contient que des secteurs disparus vaut « tous »", () => {
    expect(toZoneRevenue(ZONES, ["supprime"]).items).toHaveLength(4)
    // Un secteur disparu mêlé à un secteur qui existe est simplement ignoré.
    expect(
      toZoneRevenue(ZONES, ["supprime", "est"]).items.map((z) => z.zoneId)
    ).toEqual(["est"])
  })

  test("rien n'a été rapporté : toutes les parts à 0, aucun secteur en tête et la liste est vide de sens", () => {
    const { items, leaderId, isEmpty } = toZoneRevenue(
      [
        { zoneId: "nord", name: "Nord", amount: 0 },
        { zoneId: "sud", name: "Sud", amount: 0 },
      ],
      []
    )

    expect(items.map((zone) => zone.share)).toEqual([0, 0])
    expect(leaderId).toBeUndefined()
    expect(isEmpty).toBe(true)
  })

  test("aucun secteur : vide", () => {
    expect(toZoneRevenue([], [])).toEqual({
      items: [],
      leaderId: undefined,
      isEmpty: true,
    })
  })
})
