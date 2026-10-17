// @vitest-environment node
import { describe, expect, test } from "vitest"

import { ACTIVITIES_PAGE_SIZE } from "../dto/schema"
import { ActivitiesMock, type ActivityMockQuery } from "../mocks/activities"

const NOW = new Date(2026, 9, 17, 12, 0, 0)

const base: ActivityMockQuery = {
  type: "all",
  search: "",
  period: "30d",
  offset: 0,
}

describe("ActivitiesMock.list", () => {
  test("une page de 8, de la plus récente à la plus ancienne, avec le total", async () => {
    const page = await ActivitiesMock.list(base, NOW)
    expect(page.items).toHaveLength(ACTIVITIES_PAGE_SIZE)
    expect(page.total).toBe(24)
    expect(page.nextOffset).toBe(ACTIVITIES_PAGE_SIZE)
    const times = page.items.map((item) => item.occurredAt.getTime())
    expect(times).toEqual([...times].sort((a, b) => b - a))
  })

  test("les pages se suivent sans doublon et la dernière n'a pas de suite", async () => {
    const ids: string[] = []
    let offset: number | null = 0
    while (offset !== null) {
      const page = await ActivitiesMock.list({ ...base, offset }, NOW)
      ids.push(...page.items.map((item) => item.id))
      offset = page.nextOffset
    }
    expect(ids).toHaveLength(24)
    expect(new Set(ids).size).toBe(24)
  })

  test("la période restreint les dates : 7 jours = aujourd'hui et 6 jours avant", async () => {
    const page = await ActivitiesMock.list({ ...base, period: "7d" }, NOW)
    const oldest = new Date(2026, 9, 11, 0, 0, 0)
    expect(page.total).toBe(12)
    expect(page.items.every((item) => item.occurredAt >= oldest)).toBe(true)
  })

  test("filtre par type", async () => {
    const page = await ActivitiesMock.list({ ...base, type: "sale" }, NOW)
    expect(page.total).toBeGreaterThan(0)
    expect(page.items.every((item) => item.type === "sale")).toBe(true)
  })

  test("la recherche ignore la casse et les accents, dans le titre comme la description", async () => {
    const byTitle = await ActivitiesMock.list({ ...base, search: "VILLA" }, NOW)
    expect(byTitle.total).toBeGreaterThan(0)

    const byDescription = await ActivitiesMock.list(
      { ...base, search: "telephone" },
      NOW
    )
    expect(byDescription.items.map((item) => item.description)).toContain(
      "Numéro de téléphone mis à jour"
    )
  })

  test("aucun résultat : page vide, total 0, pas de suite", async () => {
    const page = await ActivitiesMock.list({ ...base, search: "zzzz" }, NOW)
    expect(page).toEqual({ items: [], total: 0, nextOffset: null })
  })

  test("un loyer est marqué « par mois », une vente non", async () => {
    const rentals = await ActivitiesMock.list({ ...base, type: "rental" }, NOW)
    expect(rentals.items.every((item) => item.amount?.perMonth)).toBe(true)
    const sales = await ActivitiesMock.list({ ...base, type: "sale" }, NOW)
    expect(sales.items.every((item) => item.amount?.perMonth === false)).toBe(
      true
    )
  })
})

describe("ActivitiesMock.summary", () => {
  test("quatre indicateurs pour la période demandée", async () => {
    const summary = await ActivitiesMock.summary("30d")
    expect(summary.period).toBe("30d")
    expect(summary.kpis.map((kpi) => kpi.key)).toEqual([
      "sales",
      "rentals",
      "properties",
      "clients",
    ])
  })
})
