// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  adjustmentAmount,
  adjustPrice,
  basePriceFor,
  offersCommercialMode,
  toAdjustmentFormula,
} from "../price-adjustment"

describe("adjustmentAmount", () => {
  test("le pourcentage du prix de base", () => {
    expect(adjustmentAmount(400, 20)).toBe(80)
    expect(adjustmentAmount(400, 7)).toBe(28)
    expect(adjustmentAmount(400, 0)).toBe(0)
    expect(adjustmentAmount(400, 100)).toBe(400)
  })

  test("arrondi au dollar", () => {
    expect(adjustmentAmount(333, 10)).toBe(33)
    expect(adjustmentAmount(335, 10)).toBe(34)
  })

  test("multiplie avant de diviser : pas d'écart de virgule flottante", () => {
    // (0.07 * 1000) vaut 70.00000000000001 ; (1000 * 7) / 100 vaut exactement 70.
    expect(adjustmentAmount(1000, 7)).toBe(70)
  })
})

describe("adjustPrice", () => {
  test("une augmentation ajoute le montant", () => {
    expect(adjustPrice(400, 20, "increase")).toBe(480)
    expect(adjustPrice(400, 7, "increase")).toBe(428)
  })

  test("une réduction le retire", () => {
    expect(adjustPrice(400, 20, "decrease")).toBe(320)
  })

  test("un taux nul ne change pas le prix", () => {
    expect(adjustPrice(400, 0, "increase")).toBe(400)
    expect(adjustPrice(400, 0, "decrease")).toBe(400)
  })

  test("une réduction de 100 % donne zéro, jamais un prix négatif", () => {
    expect(adjustPrice(400, 100, "decrease")).toBe(0)
  })

  test("un prix de base à zéro reste à zéro", () => {
    expect(adjustPrice(0, 50, "increase")).toBe(0)
  })
})

describe("toAdjustmentFormula", () => {
  test("écrit le calcul avec le signe de l'opérateur et le total", () => {
    expect(toAdjustmentFormula(400, 20, "decrease")).toBe(
      "400 − (400 × 20) ÷ 100 = 320"
    )
    expect(toAdjustmentFormula(400, 7, "increase")).toBe(
      "400 + (400 × 7) ÷ 100 = 428"
    )
  })
})

describe("basePriceFor", () => {
  const property = { rentalPrice: 400, salePrice: 25000 }

  test("le loyer pour une location, le prix de vente pour une vente", () => {
    expect(basePriceFor(property, "rental")).toBe(400)
    expect(basePriceFor(property, "sale")).toBe(25000)
  })
})

describe("offersCommercialMode", () => {
  test("un bien en location et vente accepte les deux", () => {
    expect(offersCommercialMode("both", "rental")).toBe(true)
    expect(offersCommercialMode("both", "sale")).toBe(true)
  })

  test("un bien en location seule ou en vente seule n'accepte que le sien", () => {
    expect(offersCommercialMode("rental", "rental")).toBe(true)
    expect(offersCommercialMode("rental", "sale")).toBe(false)
    expect(offersCommercialMode("sale", "sale")).toBe(true)
    expect(offersCommercialMode("sale", "rental")).toBe(false)
  })
})
