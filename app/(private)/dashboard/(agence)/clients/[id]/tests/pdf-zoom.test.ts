import { describe, expect, test } from "vitest"

import {
  clampPdfZoom,
  PDF_ZOOM,
  stepPdfZoom,
  toPdfPixelRatio,
} from "../services/client-documents.utils"

describe("clampPdfZoom", () => {
  test("reste entre 50 % et 300 %, à deux décimales", () => {
    expect(clampPdfZoom(0.1)).toBe(PDF_ZOOM.min)
    expect(clampPdfZoom(9)).toBe(PDF_ZOOM.max)
    expect(clampPdfZoom(1.2500000001)).toBe(1.25)
    expect(clampPdfZoom(1)).toBe(1)
  })
})

describe("stepPdfZoom", () => {
  test("avance et recule de 25 %", () => {
    expect(stepPdfZoom(1, 1)).toBe(1.25)
    expect(stepPdfZoom(1, -1)).toBe(0.75)
  })

  test("depuis un zoom intermédiaire (molette, pincement), va au multiple de 25 % le plus proche dans le sens voulu", () => {
    expect(stepPdfZoom(1.37, 1)).toBe(1.5)
    expect(stepPdfZoom(1.37, -1)).toBe(1.25)
    expect(stepPdfZoom(1.01, -1)).toBe(1)
  })

  test("s'arrête aux bornes", () => {
    expect(stepPdfZoom(PDF_ZOOM.max, 1)).toBe(PDF_ZOOM.max)
    expect(stepPdfZoom(PDF_ZOOM.min, -1)).toBe(PDF_ZOOM.min)
  })
})

describe("toPdfPixelRatio", () => {
  test("garde la netteté de l'écran quand le canevas reste raisonnable", () => {
    expect(toPdfPixelRatio(600, 850, 2)).toBe(2)
  })

  test("baisse la netteté d'une grande page (300 % sur un écran Retina) pour tenir sous 16 millions de pixels", () => {
    const ratio = toPdfPixelRatio(1900, 2700, 3)
    expect(ratio).toBeLessThan(3)
    expect(1900 * ratio * (2700 * ratio)).toBeLessThanOrEqual(16_000_001)
  })

  test("ne descend jamais sous 1, ni ne plante sur une taille nulle", () => {
    expect(toPdfPixelRatio(20000, 30000, 2)).toBe(1)
    expect(toPdfPixelRatio(0, 0, 2)).toBe(2)
  })
})
