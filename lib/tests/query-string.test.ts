// @vitest-environment node
import { describe, expect, test } from "vitest"

import { toQueryString } from "../query-string"

describe("toQueryString", () => {
  test("écrit les valeurs en texte, booléens et nombres compris", () => {
    expect(toQueryString({ page: 2, isDead: false, search: "jean" })).toBe(
      "page=2&isDead=false&search=jean"
    )
  })

  test("omet les valeurs absentes : undefined, null et texte vide", () => {
    expect(
      toQueryString({ page: 1, search: "", gender: undefined, isDead: null })
    ).toBe("page=1")
  })

  test("garde 0 et false, qui sont des valeurs", () => {
    expect(toQueryString({ page: 0, isDead: false })).toBe(
      "page=0&isDead=false"
    )
  })

  test("encode les caractères spéciaux", () => {
    expect(toQueryString({ search: "100% sûr & co" })).toBe(
      "search=100%25+s%C3%BBr+%26+co"
    )
  })

  test("un objet vide donne une query string vide", () => {
    expect(toQueryString({})).toBe("")
  })
})
