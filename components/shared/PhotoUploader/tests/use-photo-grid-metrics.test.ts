import { describe, expect, test } from "vitest"

import { parseTracks, spreadGap } from "../hooks/use-photo-grid-metrics"

describe("parseTracks", () => {
  test("lit une largeur par colonne tracée, telle que le navigateur la résout", () => {
    expect(parseTracks("176px 176px 176px 176px")).toEqual([176, 176, 176, 176])
    expect(parseTracks("167.5px 167.5px 167.5px")).toEqual([
      167.5, 167.5, 167.5,
    ])
    expect(parseTracks("176px")).toEqual([176])
  })

  test("sans grille (none, vide : jsdom ne calcule rien), aucune colonne", () => {
    expect(parseTracks("none")).toEqual([])
    expect(parseTracks("")).toEqual([])
  })
})

describe("spreadGap", () => {
  test("répartit la largeur restante entre les intervalles des colonnes", () => {
    // Quatre colonnes de 176 px dans 806 px : il reste 102 px, partagés entre trois intervalles.
    expect(spreadGap([176, 176, 176, 176], 806)).toBe(34)
    // Trois colonnes de 176 px dans 686 px.
    expect(spreadGap([176, 176, 176], 686)).toBe(79)
  })

  test("quand les colonnes remplissent la largeur, l'écart est celui qu'il reste (nul ici : pas de gouttière dans la mesure)", () => {
    expect(spreadGap([100, 100, 100], 300)).toBe(0)
  })

  test("jamais négatif : des colonnes plus larges que la grille ne donnent pas un écart inverse", () => {
    expect(spreadGap([176, 176], 300)).toBe(0)
  })

  test("une seule colonne : rien à répartir", () => {
    expect(spreadGap([176], 800)).toBeNull()
    expect(spreadGap([], 800)).toBeNull()
  })
})
