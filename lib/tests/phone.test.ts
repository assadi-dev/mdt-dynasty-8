import { describe, expect, test } from "vitest"

import {
  PHONE_MAX_LENGTH,
  PHONE_PREFIX,
  PHONE_SUFFIX_MAX_LENGTH,
  normalizePhoneSuffix,
  toPhone,
  toPhoneSuffix,
} from "../phone"

describe("le format 555-XXXX", () => {
  test("le préfixe est 555 ; la seule borne est celle de l'API, préfixe et tiret compris", () => {
    expect(PHONE_PREFIX).toBe("555")
    expect(PHONE_SUFFIX_MAX_LENGTH).toBe(16)
    expect(toPhone("0".repeat(PHONE_SUFFIX_MAX_LENGTH))).toHaveLength(
      PHONE_MAX_LENGTH
    )
  })
})

describe("toPhone", () => {
  test("pose le préfixe et le tiret devant ce qui a été saisi", () => {
    expect(toPhone("1728")).toBe("555-1728")
    expect(toPhone("0001")).toBe("555-0001")
  })

  test("sans longueur imposée : trois chiffres ou six, le préfixe se pose pareil", () => {
    expect(toPhone("172")).toBe("555-172")
    expect(toPhone("172839")).toBe("555-172839")
  })

  test("garde les zéros du début (un nombre les perdrait)", () => {
    expect(toPhone("0042")).toBe("555-0042")
  })
})

describe("toPhoneSuffix", () => {
  test.each([
    ["555-1728", "1728"],
    ["555-0101", "0101"],
    ["555 1728", "1728"],
    ["(555) 1728", "1728"],
    ["555.1728", "1728"],
    ["5551728", "1728"],
    [" 555-1728 ", "1728"],
  ])("%s → %s : les écritures d'un même numéro", (phone, suffix) => {
    expect(toPhoneSuffix(phone)).toBe(suffix)
  })

  test("sans longueur imposée : un numéro plus court ou plus long garde tous ses chiffres", () => {
    expect(toPhoneSuffix("555-172")).toBe("172")
    expect(toPhoneSuffix("555-17289")).toBe("17289")
    expect(toPhoneSuffix("555-123456789")).toBe("123456789")
  })

  test("un numéro qui commence comme son préfixe garde ses chiffres : « 555-5551 » → « 5551 »", () => {
    expect(toPhoneSuffix("555-5551")).toBe("5551")
  })

  test.each([
    ["vide", ""],
    ["un autre préfixe", "556-1728"],
    ["le préfixe seul", "555"],
    ["le préfixe et son tiret seuls", "555-"],
    ["un numéro réel", "06 12 34 56 78"],
    ["sans préfixe", "1728"],
    ["du texte", "abc"],
  ])("%s → vide (le champ demandera un numéro valide)", (_, phone) => {
    expect(toPhoneSuffix(phone)).toBe("")
  })

  test("aller-retour : toPhone(toPhoneSuffix(n)) redonne le numéro au format canonique", () => {
    for (const phone of ["555-0000", "555-1728", "555-9999", "555-12345"]) {
      expect(toPhone(toPhoneSuffix(phone))).toBe(phone)
    }
  })
})

describe("normalizePhoneSuffix (ce que garde le champ)", () => {
  test.each([
    ["1728", "1728"],
    ["17", "17"],
    ["", ""],
    ["1a7b2c8", "1728"],
    ["17 28", "1728"],
    ["abc", ""],
    ["+-.()", ""],
  ])("%j → %j : seuls les chiffres restent", (input, expected) => {
    expect(normalizePhoneSuffix(input)).toBe(expected)
  })

  test("aucune limite de nombre : tout ce qui est numérique est gardé", () => {
    expect(normalizePhoneSuffix("17289")).toBe("17289")
    expect(normalizePhoneSuffix("1728999")).toBe("1728999")
    expect(normalizePhoneSuffix("1".repeat(40))).toBe("1".repeat(40))
  })

  test("les zéros du début sont gardés", () => {
    expect(normalizePhoneSuffix("0042")).toBe("0042")
    expect(normalizePhoneSuffix("000")).toBe("000")
  })

  test.each([
    ["555-1728", "1728"],
    ["555 1728", "1728"],
    ["(555) 1728", "1728"],
    ["555.1728", "1728"],
    ["  555-0101  ", "0101"],
    ["555-17289", "17289"],
    ["555-123-456", "123456"],
  ])(
    "un numéro entier collé, %j, perd son préfixe → %j",
    (pasted, expected) => {
      expect(normalizePhoneSuffix(pasted)).toBe(expected)
    }
  )

  test("sans séparateur on ne sait pas où finit le préfixe : « 5551728 » reste un numéro qui commence par 555", () => {
    expect(normalizePhoneSuffix("5551728")).toBe("5551728")
  })

  test("un numéro qui commence comme le préfixe se tape chiffre après chiffre sans rien perdre", () => {
    let field = ""
    for (const digit of "5551728") field = normalizePhoneSuffix(field + digit)
    expect(field).toBe("5551728")
  })

  test("taper « 555 », puis un tiret, ne retire rien : le séparateur seul n'est pas un collage", () => {
    expect(normalizePhoneSuffix("555-")).toBe("555")
    expect(normalizePhoneSuffix("555 ")).toBe("555")
    // Le tiret est ignoré à la frappe : le chiffre suivant s'ajoute aux trois premiers.
    expect(normalizePhoneSuffix("555" + "1")).toBe("5551")
  })

  test("ne rend jamais autre chose que des chiffres", () => {
    for (const input of ["", "x", "555", "555-", "555-17", "é#1&2", "55 5-5"]) {
      expect(normalizePhoneSuffix(input)).toMatch(/^\d*$/)
    }
  })
})
