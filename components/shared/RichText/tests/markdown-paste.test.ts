import { describe, expect, test } from "vitest"

import { looksLikeMarkdown } from "../markdown-paste"

describe("looksLikeMarkdown", () => {
  test.each([
    ["un titre", "# Titre"],
    ["un titre de niveau 3", "Intro\n\n### Détails"],
    ["une liste à puces", "- un\n- deux"],
    ["une liste à puces par astérisque", "* un\n* deux"],
    ["une liste numérotée", "1. un\n2. deux"],
    ["une citation", "> Vue mer"],
    ["un filet", "Avant\n\n---\n\nAprès"],
    ["du gras", "Une **grande** villa"],
    ["de l'italique", "Une *grande* villa"],
    ["du barré", "~~vendu~~"],
    ["un lien", "Voir [le site](https://example.com)"],
    ["un bloc de code", "```\ncode\n```"],
  ])("reconnaît %s", (_name, text) => {
    expect(looksLikeMarkdown(text)).toBe(true)
  })

  test.each([
    ["une phrase", "Une grande villa avec terrasse."],
    ["plusieurs lignes de texte", "Ligne 1\nLigne 2\n\nLigne 3"],
    ["un prix avec astérisque", "2 * 3 = 6"],
    ["un nombre en début de ligne", "2026 était une belle année"],
    ["un tiret dans un mot", "porte-fenêtre et sous-sol"],
    ["un dièse dans un mot", "Bâtiment #3"],
    ["du texte vide", ""],
  ])("laisse %s tel quel", (_name, text) => {
    expect(looksLikeMarkdown(text)).toBe(false)
  })
})
