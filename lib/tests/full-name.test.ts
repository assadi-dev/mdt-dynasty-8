// @vitest-environment node
import { describe, expect, test } from "vitest"

import { splitFullName, toFullName, toInitials } from "../full-name"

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

describe("toFullName", () => {
  test("« Prénom Nom » : le prénom d'abord, puis le nom", () => {
    expect(toFullName({ firstName: "Dominic", lastName: "Weston" })).toBe(
      "Dominic Weston"
    )
  })

  test("un prénom ou un nom en plusieurs mots est gardé tel quel", () => {
    expect(toFullName({ firstName: "Jean Marc", lastName: "Le Gall" })).toBe(
      "Jean Marc Le Gall"
    )
  })

  test("sans espace parasite quand l'un des deux manque", () => {
    expect(toFullName({ firstName: "Admin", lastName: "" })).toBe("Admin")
    expect(toFullName({ firstName: "", lastName: "Weston" })).toBe("Weston")
  })

  test("accepte tout objet qui porte prénom et nom (fiche, client…)", () => {
    const client = {
      id: "c1",
      firstName: "Malick",
      lastName: "Drake",
      phone: "555",
    }
    expect(toFullName(client)).toBe("Malick Drake")
  })

  test("est l'inverse de splitFullName pour un nom en deux mots", () => {
    expect(toFullName(splitFullName("Dominic Weston"))).toBe("Dominic Weston")
  })
})

describe("toInitials", () => {
  test("première lettre du prénom, puis du nom, en majuscules", () => {
    expect(toInitials({ firstName: "dominic", lastName: "weston" })).toBe("DW")
  })

  test("suit l'ordre du nom affiché, même pour un prénom en deux mots", () => {
    expect(toInitials({ firstName: "Joseph Merlin", lastName: "Gates" })).toBe(
      "JG"
    )
  })

  test("un nom de famille vide ne laisse que l'initiale du prénom ; un accent est gardé", () => {
    expect(toInitials({ firstName: "Admin", lastName: "" })).toBe("A")
    expect(toInitials({ firstName: "Élodie", lastName: "Dupont" })).toBe("ÉD")
  })
})
