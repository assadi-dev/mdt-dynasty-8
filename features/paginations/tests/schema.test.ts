// @vitest-environment node
import { describe, expect, test } from "vitest"
import { z } from "zod"

import { booleanParam } from "@/core/params"

import { createCollectionQuerySchema, SEARCH_MAX_LENGTH } from "../dto/schema"

// Une ressource inventée : le schéma est générique, ces tests ne dépendent d'aucune feature.
const schema = createCollectionQuerySchema({
  sortFields: ["name", "createdAt"],
  defaultOrderBy: "createdAt",
  filters: {
    status: z.enum(["ACTIVE", "LOCKED"]).optional(),
    archived: booleanParam("Filtre « archivé » invalide.").optional(),
  },
})

const parse = (query: Record<string, unknown>) => schema.safeParse(query)

describe("createCollectionQuerySchema", () => {
  test("sans rien : première page, taille par défaut, tri par défaut, aucun filtre", () => {
    expect(parse({}).data).toEqual({
      page: 1,
      pageSize: 25,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })

  test("lit une query string complète (tout est du texte)", () => {
    expect(
      parse({
        page: "2",
        pageSize: "50",
        search: "  office ",
        orderBy: "name",
        orderDirection: "asc",
        status: "ACTIVE",
        archived: "false",
      }).data
    ).toEqual({
      page: 2,
      pageSize: 50,
      search: "office",
      orderBy: "name",
      orderDirection: "asc",
      status: "ACTIVE",
      archived: false,
    })
  })

  test("accepte aussi les valeurs déjà typées d'un appelant TypeScript", () => {
    expect(parse({ page: 3, pageSize: 10, archived: true }).data).toMatchObject(
      { page: 3, pageSize: 10, archived: true }
    )
  })

  test("un filtre absent reste absent : « pas de filtre », pas « faux »", () => {
    const { data } = parse({})
    expect(data).not.toHaveProperty("status")
    expect(data).not.toHaveProperty("archived")
  })

  test("ignore les clés inconnues", () => {
    expect(parse({ foo: "bar" }).success).toBe(true)
  })

  test.each([
    ["une colonne de tri hors liste", { orderBy: "password" }],
    ["un sens de tri inconnu", { orderDirection: "up" }],
    ["une valeur de filtre invalide", { status: "DELETED" }],
    ["un booléen de filtre invalide", { archived: "peut-être" }],
    ["une taille de page au-dessus du maximum", { pageSize: "500" }],
    ["une page sous 1", { page: "0" }],
    ["une page qui n'est pas un nombre", { page: "abc" }],
    [
      "une recherche trop longue",
      { search: "a".repeat(SEARCH_MAX_LENGTH + 1) },
    ],
  ])("refuse %s", (_, query) => {
    expect(parse(query).success).toBe(false)
  })

  test("le refus d'une colonne de tri parle français", () => {
    expect(parse({ orderBy: "password" }).error?.issues[0].message).toBe(
      "Tri invalide."
    )
  })
})
