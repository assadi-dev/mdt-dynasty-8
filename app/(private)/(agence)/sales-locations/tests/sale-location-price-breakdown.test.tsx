import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, test } from "vitest"

import { SALE_LOCATION } from "@/constants/sale-location"
import { priceBreakdown } from "@/lib/price-adjustment"

import { SaleLocationPriceBreakdown } from "../components/form/sale-location-price-breakdown"

afterEach(cleanup)

const T = SALE_LOCATION.form.summary

const MARGIN = { name: "Location LS", value: 10, operator: "increase" } as const

// `count` taxes de 5 % : 60 $ + 10 % = 66 $, puis 5 % de 66 = 3,3 → 3 $ chacune.
const taxesOf = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `tax-${index + 1}`,
    name: `Taxe ${index + 1}`,
    value: 5,
  }))

function renderBreakdown(taxCount: number) {
  const taxes = taxesOf(taxCount)
  render(
    <SaleLocationPriceBreakdown
      breakdown={priceBreakdown(60, MARGIN, taxes)}
      margin={MARGIN}
      taxes={taxes}
    />
  )
  return taxes
}

describe("jusqu'à trois taxes", () => {
  test("chaque taxe a sa ligne, sans bouton à déplier", () => {
    renderBreakdown(3)

    for (const name of ["Taxe 1", "Taxe 2", "Taxe 3"]) {
      expect(screen.getByText(name)).toBeInTheDocument()
    }
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
    expect(screen.queryByText(T.taxesGroup(3))).not.toBeInTheDocument()
  })

  test("sans taxe : le prix, la marge et le total seulement", () => {
    renderBreakdown(0)

    expect(screen.getByText(T.basePrice)).toBeInTheDocument()
    expect(screen.getByText(T.margin)).toBeInTheDocument()
    expect(screen.queryByText(T.subtotal)).not.toBeInTheDocument()
    expect(screen.getByText("66 $")).toBeInTheDocument()
  })
})

describe("au-delà de trois taxes", () => {
  test("elles se regroupent sur une ligne fermée, qui porte leur somme", () => {
    renderBreakdown(4)

    const toggle = screen.getByRole("button", { name: T.taxesGroup(4) })
    expect(toggle).toHaveAttribute("aria-expanded", "false")
    // 4 × 3 $ = 12 $.
    expect(screen.getByText("+ 12 $")).toBeInTheDocument()
    for (const name of ["Taxe 1", "Taxe 2", "Taxe 3", "Taxe 4"]) {
      expect(screen.queryByText(name)).not.toBeInTheDocument()
    }
  })

  test("le sous-total et le total restent visibles, repliées ou non", () => {
    renderBreakdown(4)

    // 60 + 10 % = 66 $ ; 66 + 12 = 78 $.
    expect(screen.getByText(T.subtotal)).toBeInTheDocument()
    expect(screen.getByText("66 $")).toBeInTheDocument()
    expect(screen.getByText(T.total)).toBeInTheDocument()
    expect(screen.getByText("78 $")).toBeInTheDocument()
  })

  test("un clic déplie le détail, un second le replie", () => {
    renderBreakdown(4)
    const toggle = screen.getByRole("button", { name: T.taxesGroup(4) })

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute("aria-expanded", "true")
    for (const name of ["Taxe 1", "Taxe 2", "Taxe 3", "Taxe 4"]) {
      expect(screen.getByText(name)).toBeInTheDocument()
    }
    expect(screen.getAllByText(/\+ 5 % du sous-total/)).toHaveLength(4)

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByText("Taxe 1")).not.toBeInTheDocument()
  })
})
