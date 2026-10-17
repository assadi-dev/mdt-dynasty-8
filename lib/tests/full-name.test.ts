// @vitest-environment node
import { describe, expect, test } from "vitest"

import { joinFullName, splitFullName } from "../full-name"

describe("splitFullName", () => {
  test("le premier mot est le prénom, le reste le nom", () => {
    expect(splitFullName("Weston Dominic")).toEqual({
      firstName: "Weston",
      lastName: "Dominic",
    })
    expect(splitFullName("Jean Pierre Dupont")).toEqual({
      firstName: "Jean",
      lastName: "Pierre Dupont",
    })
  })

  test("ignore les espaces en trop", () => {
    expect(splitFullName("  Weston   Dominic  ")).toEqual({
      firstName: "Weston",
      lastName: "Dominic",
    })
  })

  test("un seul mot : nom de famille vide ; texte vide : tout vide", () => {
    expect(splitFullName("Admin")).toEqual({ firstName: "Admin", lastName: "" })
    expect(splitFullName("   ")).toEqual({ firstName: "", lastName: "" })
  })
})

describe("joinFullName", () => {
  test("assemble prénom et nom, sans espace parasite", () => {
    expect(joinFullName({ firstName: "Weston", lastName: "Dominic" })).toBe(
      "Weston Dominic"
    )
    expect(joinFullName({ firstName: "Admin", lastName: "" })).toBe("Admin")
  })
})
