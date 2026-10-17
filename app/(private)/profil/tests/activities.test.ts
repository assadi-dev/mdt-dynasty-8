// @vitest-environment node
import { describe, expect, test } from "vitest"

import type { Activity } from "@/features/audit/dto/schema"

import {
  formatActivityAmount,
  formatKpiDelta,
  groupActivitiesByDay,
} from "../services/activities"

const NOW = new Date(2026, 9, 17, 12, 0, 0)

function activity(id: string, occurredAt: Date): Activity {
  return {
    id,
    type: "client",
    title: id,
    description: "",
    amount: null,
    occurredAt,
  }
}

describe("groupActivitiesByDay", () => {
  test("regroupe par jour en gardant l'ordre reçu", () => {
    const days = groupActivitiesByDay(
      [
        activity("a", new Date(2026, 9, 17, 11, 20)),
        activity("b", new Date(2026, 9, 17, 9, 42)),
        activity("c", new Date(2026, 9, 16, 17, 48)),
        activity("d", new Date(2026, 9, 5, 18, 20)),
      ],
      NOW
    )
    expect(days.map((day) => day.label)).toEqual([
      "Aujourd'hui",
      "Hier",
      "Lundi 5 octobre",
    ])
    expect(days.map((day) => day.items.map((item) => item.id))).toEqual([
      ["a", "b"],
      ["c"],
      ["d"],
    ])
  })

  test("l'année s'ajoute au libellé d'un jour d'une autre année", () => {
    const [day] = groupActivitiesByDay(
      [activity("a", new Date(2025, 9, 5, 10, 0))],
      NOW
    )
    expect(day.label).toBe("Dimanche 5 octobre 2025")
  })

  test("deux jours identiques mais non consécutifs restent deux groupes", () => {
    const days = groupActivitiesByDay(
      [
        activity("a", new Date(2026, 9, 17, 11)),
        activity("b", new Date(2026, 9, 16, 11)),
        activity("c", new Date(2026, 9, 17, 8)),
      ],
      NOW
    )
    expect(days).toHaveLength(3)
  })

  test("aucune activité : aucun groupe", () => {
    expect(groupActivitiesByDay([], NOW)).toEqual([])
  })
})

describe("formatActivityAmount", () => {
  // Le séparateur de milliers est une espace insécable fine : on le normalise.
  const plain = (text: string) => text.replace(/\s/g, " ")

  test("vente : montant seul ; loyer : par mois", () => {
    expect(
      plain(formatActivityAmount({ value: 1_250_000, perMonth: false }))
    ).toBe("1 250 000 $")
    expect(plain(formatActivityAmount({ value: 12_500, perMonth: true }))).toBe(
      "12 500 $ / mois"
    )
  })
})

describe("formatKpiDelta", () => {
  test("hausse, stabilité, baisse", () => {
    expect(formatKpiDelta(2)).toBe("+2 vs période précédente")
    expect(formatKpiDelta(0)).toBe("= période précédente")
    expect(formatKpiDelta(-3)).toBe("−3 vs période précédente")
  })
})
