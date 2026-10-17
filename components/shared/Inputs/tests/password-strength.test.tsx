import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { getPasswordStrength, PasswordStrength } from "../password-strength"

const passed = (password: string) =>
  getPasswordStrength(password)
    .rules.filter((rule) => rule.passed)
    .map((rule) => rule.key)

describe("getPasswordStrength — règles", () => {
  test("longueur : 8 caractères pile suffisent, 7 non", () => {
    expect(passed("abcdefgh")).toContain("length")
    expect(passed("abcdefg")).not.toContain("length")
  })

  test("majuscule, accentuée comprise", () => {
    expect(passed("abc")).not.toContain("uppercase")
    expect(passed("aBc")).toContain("uppercase")
    expect(passed("éa")).not.toContain("uppercase")
    expect(passed("Éa")).toContain("uppercase")
  })

  test("chiffre", () => {
    expect(passed("abc")).not.toContain("digit")
    expect(passed("abc4")).toContain("digit")
  })

  test("caractère spécial : ni lettre, ni chiffre, ni espace", () => {
    expect(passed("abc 123")).not.toContain("special")
    expect(passed("abc!")).toContain("special")
    expect(passed("abc_")).toContain("special")
    expect(passed("été")).not.toContain("special")
  })
})

describe("getPasswordStrength — niveau", () => {
  test("vide : aucune barre, aucun libellé", () => {
    expect(getPasswordStrength("")).toMatchObject({
      level: "empty",
      label: "",
      score: 0,
    })
  })

  test("le niveau suit le nombre de règles cochées", () => {
    expect(getPasswordStrength("abcdefgh")).toMatchObject({
      level: "weak",
      score: 1,
    })
    expect(getPasswordStrength("abcdefgH")).toMatchObject({
      level: "fair",
      score: 2,
    })
    expect(getPasswordStrength("abcdefH1")).toMatchObject({
      level: "good",
      score: 3,
    })
    expect(getPasswordStrength("abcdeH1!")).toMatchObject({
      level: "strong",
      label: "Robuste",
      score: 4,
    })
  })

  test("sous la longueur minimale, jamais mieux que « Faible », même avec les autres règles", () => {
    expect(getPasswordStrength("A1!")).toMatchObject({
      level: "weak",
      label: "Faible",
      score: 1,
    })
  })
})

describe("<PasswordStrength />", () => {
  test("expose la jauge et chaque règle à l'accessibilité", () => {
    render(<PasswordStrength password="abcdeH1!" />)
    const meter = screen.getByRole("meter", {
      name: "Robustesse du mot de passe",
    })
    expect(meter).toHaveAttribute("aria-valuenow", "4")
    expect(meter).toHaveAttribute("aria-valuetext", "Robuste")
    expect(screen.getAllByText(/: validé/)).toHaveLength(4)
  })

  test("mot de passe vide : règles à remplir, jauge non renseignée", () => {
    render(<PasswordStrength password="" />)
    expect(screen.getByRole("meter")).toHaveAttribute(
      "aria-valuetext",
      "Non renseigné"
    )
    expect(screen.getAllByText(/: à remplir/)).toHaveLength(4)
  })
})
