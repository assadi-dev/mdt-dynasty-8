// @vitest-environment node
import { describe, expect, test } from "vitest"

import { SEO_DESCRIPTION_MAX_LENGTH } from "@/core/page-and-routes"

import { toPropertySeoDescription } from "../services/catalog-property.utils"

const SUFFIX = " · Dynasty 8, serveur GTA RP Flashback WL."

// Un bien sans accroche ni texte, que les tests complètent.
const property = {
  name: "Villa Aurore",
  tagline: "",
  description: null,
  status: "available" as const,
  prices: { rental: null, sale: null },
  storage: { type: "none" as const, capacity: null },
  isFurnished: true,
}

describe("toPropertySeoDescription", () => {
  test("l'accroche, le texte sans sa mise en forme Markdown, puis les faits du bien", () => {
    expect(
      toPropertySeoDescription({
        ...property,
        tagline: "Vue sur la baie",
        description: "## Atouts\n\n- **Piscine**\n- Garage",
      })
    ).toBe(`Vue sur la baie — Atouts Piscine Garage — Bien meublé${SUFFIX}`)
  })

  test("sans texte : le nom, l'offre et le coffre", () => {
    expect(
      toPropertySeoDescription({
        ...property,
        prices: { rental: 250, sale: 30000 },
        storage: { type: "chest", capacity: 1500 },
      })
    ).toBe(
      `Villa Aurore — Bien meublé à louer ou à vendre, coffre de 1 500 kg${SUFFIX}`
    )
  })

  test.each([
    [{ rental: 250, sale: null }, "Bien non meublé à louer"],
    [{ rental: null, sale: 30000 }, "Bien non meublé à vendre"],
  ])("l'offre suit les prix publics (%o)", (prices, facts) => {
    expect(
      toPropertySeoDescription({ ...property, isFurnished: false, prices })
    ).toBe(`Villa Aurore — ${facts}${SUFFIX}`)
  })

  test("un bien indisponible ne s'annonce ni à louer ni à vendre", () => {
    expect(
      toPropertySeoDescription({
        ...property,
        status: "unavailable",
        prices: { rental: 250, sale: 30000 },
      })
    ).toBe(`Villa Aurore — Bien meublé${SUFFIX}`)
  })

  test("un long texte est coupé entre deux mots, sans les faits, la fin reste entière", () => {
    const result = toPropertySeoDescription({
      ...property,
      description: "terrasse ".repeat(60),
    })

    expect(result.length).toBeLessThanOrEqual(SEO_DESCRIPTION_MAX_LENGTH)
    expect(result.endsWith(`terrasse…${SUFFIX}`)).toBe(true)
    expect(result).not.toContain("meublé")
  })

  test("un mot sans espace plus long que la place est coupé lui aussi", () => {
    const result = toPropertySeoDescription({
      ...property,
      tagline: "a".repeat(300),
    })

    expect(result).toHaveLength(SEO_DESCRIPTION_MAX_LENGTH)
  })
})
