// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { PropertiesServicesImpl } from "@/features/properties/services"

import robots from "../robots"
import sitemap from "../sitemap"

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }))
vi.mock("@/core/env", () => ({
  ENV: { BETTER_AUTH_URL: "https://dynasty.test" },
}))
vi.mock("@/features/properties/services", () => ({
  PropertiesServicesImpl: { catalogCollections: vi.fn() },
}))

const catalogCollections = vi.mocked(PropertiesServicesImpl.catalogCollections)

// Une page du catalogue : seuls les ids et le nombre de pages comptent pour le sitemap.
const catalogPage = (ids: string[], pageCount: number) => ({
  items: ids.map((id) => ({
    id,
    name: id,
    status: "available" as const,
    coverUrl: null,
  })),
  total: ids.length,
  page: 1,
  pageSize: 100,
  pageCount,
  availableTotal: ids.length,
})

// Corps entre accolades : une fonction rendue par `beforeEach` serait rappelée comme nettoyage.
beforeEach(() => {
  catalogCollections.mockReset()
})

describe("sitemap.xml", () => {
  test("les pages publiques, puis la fiche de chaque bien, toutes pages du catalogue lues", async () => {
    catalogCollections
      .mockResolvedValueOnce(catalogPage(["a", "b"], 2))
      .mockResolvedValueOnce(catalogPage(["c"], 2))

    expect((await sitemap()).map(({ url }) => url)).toEqual([
      "https://dynasty.test/",
      "https://dynasty.test/properties",
      "https://dynasty.test/decorators",
      "https://dynasty.test/properties/a",
      "https://dynasty.test/properties/b",
      "https://dynasty.test/properties/c",
    ])
    expect(catalogCollections.mock.calls).toEqual([
      [{ page: 1, pageSize: 100 }],
      [{ page: 2, pageSize: 100 }],
    ])
  })

  test("un catalogue vide : les seules pages publiques", async () => {
    catalogCollections.mockResolvedValue(catalogPage([], 0))

    expect(await sitemap()).toHaveLength(3)
    expect(catalogCollections).toHaveBeenCalledOnce()
  })

  test("une panne remonte : pas de sitemap amputé de ses biens", async () => {
    catalogCollections.mockRejectedValue(new Error("connexion perdue"))

    await expect(sitemap()).rejects.toThrow("connexion perdue")
  })
})

describe("robots.txt", () => {
  test("annonce le sitemap et laisse la connexion explorable (pour son noindex)", async () => {
    const { sitemap: url, rules } = await robots()

    expect(url).toBe("https://dynasty.test/sitemap.xml")
    expect(JSON.stringify(rules)).not.toContain("/connexion")
  })

  // Un `Allow: /` placé avant les `Disallow` les annule chez un robot qui s'arrête à la première règle qui convient.
  test("n'ouvre explicitement que la route des photos", async () => {
    const { rules } = await robots()

    expect(rules).toMatchObject({ allow: "/api/v1/media" })
  })
})
