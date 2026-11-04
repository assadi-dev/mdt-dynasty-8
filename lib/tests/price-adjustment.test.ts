// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  adjustmentAmount,
  adjustPrice,
  basePriceFor,
  offersCommercialMode,
  priceBreakdown,
  taxAmount,
  toAdjustmentFormula,
  toFixedFormula,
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

describe("taxAmount", () => {
  test("un pourcentage : une part du prix, arrondie au dollar", () => {
    expect(taxAmount(400, { type: "percent", value: 7 })).toBe(28)
    expect(taxAmount(333, { type: "percent", value: 7 })).toBe(23)
    expect(taxAmount(400, { type: "percent", value: 0 })).toBe(0)
  })

  test("sans type : un pourcentage (taxes figées avant les types de taxe)", () => {
    expect(taxAmount(400, { value: 7 })).toBe(28)
    expect(taxAmount(400, { value: 7 })).toBe(
      taxAmount(400, { type: "percent", value: 7 })
    )
  })

  test("un montant fixe : la valeur telle quelle, quel que soit le prix", () => {
    expect(taxAmount(400, { type: "fixed", value: 500 })).toBe(500)
    expect(taxAmount(0, { type: "fixed", value: 500 })).toBe(500)
    expect(taxAmount(2_000_000, { type: "fixed", value: 500 })).toBe(500)
    expect(taxAmount(400, { type: "fixed", value: 0 })).toBe(0)
  })
})

describe("toFixedFormula", () => {
  test("écrit l'addition : « 400 + 500 = 900 »", () => {
    expect(toFixedFormula(400, 500)).toBe("400 + 500 = 900")
    expect(toFixedFormula(1200, 0)).toBe("1200 + 0 = 1200")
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

describe("priceBreakdown", () => {
  test("la marge sur le prix du bien, puis les taxes sur le prix après marge (60 $, + 10 %, taxe 7 %)", () => {
    expect(
      priceBreakdown(60, { value: 10, operator: "increase" }, [{ value: 7 }])
    ).toEqual({
      base: 60,
      marginAmount: 6,
      subtotal: 66,
      taxAmounts: [5],
      total: 71,
    })
  })

  test("une réduction donne un montant de marge négatif", () => {
    expect(
      priceBreakdown(400, { value: 20, operator: "decrease" }, [])
    ).toEqual({
      base: 400,
      marginAmount: -80,
      subtotal: 320,
      taxAmounts: [],
      total: 320,
    })
  })

  test("chaque taxe se calcule sur le même sous-total, pas l'une sur l'autre", () => {
    const breakdown = priceBreakdown(100, { value: 10, operator: "increase" }, [
      { value: 10 },
      { value: 3 },
    ])
    expect(breakdown.subtotal).toBe(110)
    expect(breakdown.taxAmounts).toEqual([11, 3])
    expect(breakdown.total).toBe(124)
  })

  test("une marge à 0 et aucune taxe : le prix ne change pas", () => {
    expect(
      priceBreakdown(60, { value: 0, operator: "increase" }, []).total
    ).toBe(60)
  })

  test("le total est la somme des montants arrondis un par un", () => {
    const breakdown = priceBreakdown(335, { value: 0, operator: "increase" }, [
      { value: 10 },
      { value: 10 },
    ])
    expect(breakdown.taxAmounts).toEqual([34, 34])
    expect(breakdown.total).toBe(403)
  })

  test("une taxe sans type est un pourcentage : les taxes figées avant les types de taxe se lisent comme avant", () => {
    const margin = { value: 10, operator: "increase" } as const
    expect(priceBreakdown(60, margin, [{ value: 7 }])).toEqual(
      priceBreakdown(60, margin, [{ type: "percent", value: 7 }])
    )
  })

  test("une taxe fixe s'ajoute telle quelle au prix après marge (60 $, + 10 %, 500 $ fixes)", () => {
    expect(
      priceBreakdown(60, { value: 10, operator: "increase" }, [
        { type: "fixed", value: 500 },
      ])
    ).toEqual({
      base: 60,
      marginAmount: 6,
      subtotal: 66,
      taxAmounts: [500],
      total: 566,
    })
  })

  test("un montant fixe ne dépend ni du prix ni de la marge", () => {
    for (const [base, margin] of [
      [0, { value: 0, operator: "increase" }],
      [400, { value: 20, operator: "decrease" }],
      [2_000_000, { value: 50, operator: "increase" }],
    ] as const) {
      expect(
        priceBreakdown(base, margin, [{ type: "fixed", value: 500 }]).taxAmounts
      ).toEqual([500])
    }
  })

  test("un pourcentage se calcule sur le sous-total, jamais sur une taxe fixe ni sur une autre taxe", () => {
    const margin = { value: 10, operator: "increase" } as const
    const breakdown = priceBreakdown(100, margin, [
      { type: "fixed", value: 500 },
      { type: "percent", value: 10 },
      { type: "fixed", value: 25 },
      { type: "percent", value: 3 },
    ])
    expect(breakdown.subtotal).toBe(110)
    // 500 $, 10 % de 110, 25 $, 3 % de 110 (3,3 → 3) : les pourcentages ignorent les montants fixes.
    expect(breakdown.taxAmounts).toEqual([500, 11, 25, 3])
    expect(breakdown.total).toBe(649)
  })

  test("l'ordre des taxes change l'ordre des lignes, pas le total", () => {
    const margin = { value: 10, operator: "increase" } as const
    const fee = { type: "fixed", value: 500 } as const
    const sales = { type: "percent", value: 7 } as const
    const a = priceBreakdown(60, margin, [fee, sales])
    const b = priceBreakdown(60, margin, [sales, fee])
    expect(a.taxAmounts).toEqual([500, 5])
    expect(b.taxAmounts).toEqual([5, 500])
    expect(a.total).toBe(b.total)
    expect(a.total).toBe(571)
  })

  test("une taxe fixe de 0 $ n'ajoute rien", () => {
    expect(
      priceBreakdown(60, { value: 0, operator: "increase" }, [
        { type: "fixed", value: 0 },
      ]).total
    ).toBe(60)
  })

  test("une réduction suivie d'une taxe fixe : le sous-total reste celui d'après la marge", () => {
    const breakdown = priceBreakdown(400, { value: 20, operator: "decrease" }, [
      { type: "fixed", value: 100 },
    ])
    expect(breakdown.marginAmount).toBe(-80)
    expect(breakdown.subtotal).toBe(320)
    expect(breakdown.total).toBe(420)
  })
})
