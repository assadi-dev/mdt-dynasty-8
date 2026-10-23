import { describe, expect, test } from "vitest"

import { slugify, toEmployeeLogin } from "../employee-login"

describe("slugify", () => {
  test("minuscules, sans accent, mots séparés par un tiret", () => {
    expect(slugify("Éloïse")).toBe("eloise")
    expect(slugify("Jean Marc")).toBe("jean-marc")
    expect(slugify("  O'Brien--Smith ")).toBe("o-brien-smith")
  })
})

describe("toEmployeeLogin", () => {
  test("`prenom.nom`", () => {
    expect(toEmployeeLogin({ firstName: "Marc", lastName: "Dupont" })).toBe(
      "marc.dupont"
    )
    expect(
      toEmployeeLogin({ firstName: "Jean Marc", lastName: "Le Gall" })
    ).toBe("jean-marc.le-gall")
  })

  test("vide si le prénom ou le nom ne donne rien", () => {
    expect(toEmployeeLogin({ firstName: "Marc", lastName: "" })).toBe("")
    expect(toEmployeeLogin({ firstName: "!!", lastName: "Dupont" })).toBe("")
  })
})
