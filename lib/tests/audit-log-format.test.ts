// @vitest-environment node
import { describe, expect, test } from "vitest"

import { dayLabel, formatAmount, groupByDay } from "../audit-log-format"

const NOW = new Date(2026, 9, 17, 12, 0, 0)

const item = (id: string, at: Date) => ({ id, at })

describe("groupByDay", () => {
  test("regroupe par jour en gardant l'ordre reçu", () => {
    const days = groupByDay(
      [
        item("a", new Date(2026, 9, 17, 11, 20)),
        item("b", new Date(2026, 9, 17, 9, 42)),
        item("c", new Date(2026, 9, 16, 17, 48)),
        item("d", new Date(2026, 9, 5, 18, 20)),
      ],
      (entry) => entry.at,
      NOW
    )
    expect(days.map((day) => day.label)).toEqual([
      "Aujourd'hui",
      "Hier",
      "Lundi 5 octobre",
    ])
    expect(days.map((day) => day.items.map((entry) => entry.id))).toEqual([
      ["a", "b"],
      ["c"],
      ["d"],
    ])
  })

  test("l'année s'ajoute au libellé d'un jour d'une autre année", () => {
    const [day] = groupByDay(
      [item("a", new Date(2025, 9, 5, 10, 0))],
      (entry) => entry.at,
      NOW
    )
    expect(day.label).toBe("Dimanche 5 octobre 2025")
  })

  test("deux jours identiques mais non consécutifs restent deux groupes : la liste n'est jamais réordonnée", () => {
    const days = groupByDay(
      [
        item("a", new Date(2026, 9, 17, 11)),
        item("b", new Date(2026, 9, 16, 11)),
        item("c", new Date(2026, 9, 17, 8)),
      ],
      (entry) => entry.at,
      NOW
    )
    expect(days).toHaveLength(3)
  })

  test("aucun élément : aucun groupe", () => {
    expect(groupByDay([], (entry: { at: Date }) => entry.at, NOW)).toEqual([])
  })
})

describe("dayLabel", () => {
  test("aujourd'hui, hier, sinon le jour en toutes lettres", () => {
    expect(dayLabel(new Date(2026, 9, 17, 1), NOW)).toBe("Aujourd'hui")
    expect(dayLabel(new Date(2026, 9, 16, 23), NOW)).toBe("Hier")
    expect(dayLabel(new Date(2026, 9, 14), NOW)).toBe("Mercredi 14 octobre")
  })
})

describe("formatAmount", () => {
  // Le séparateur de milliers est une espace insécable fine : on le normalise.
  const plain = (text: string) => text.replace(/\s/g, " ")

  test("vente : montant seul ; loyer : par mois", () => {
    expect(plain(formatAmount(1_250_000))).toBe("1 250 000 $")
    expect(plain(formatAmount(12_500, true))).toBe("12 500 $ / mois")
  })
})
