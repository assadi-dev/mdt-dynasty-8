import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, test } from "vitest"

import { TRANSACTION } from "@/constants/transaction"
import { priceBreakdown } from "@/lib/price-adjustment"

import { TransactionPriceBreakdown } from "../components/form/transaction-price-breakdown"

afterEach(cleanup)

const T = TRANSACTION.form.summary

const MARGIN = { name: "Location LS", value: 10, operator: "increase" } as const

// Une taxe cochée, comme `TransactionPriceBreakdown` la reçoit.
type TestTax = {
  id: string
  name: string
  type: "fixed" | "percent"
  value: number
}

// `count` taxes de 5 % : 60 $ + 10 % = 66 $, puis 5 % de 66 = 3,3 → 3 $ chacune.
const taxesOf = (count: number): TestTax[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `tax-${index + 1}`,
    name: `Taxe ${index + 1}`,
    type: "percent",
    value: 5,
  }))

// Une taxe fixe : 500 $ ajoutés tels quels, quel que soit le prix.
const FEE: TestTax = {
  id: "tax-fee",
  name: "Frais de dossier",
  type: "fixed",
  value: 500,
}

function renderBreakdown(taxCount: number) {
  return renderTaxes(taxesOf(taxCount))
}

function renderTaxes(taxes: TestTax[]) {
  render(
    <TransactionPriceBreakdown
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

describe("une taxe fixe", () => {
  // 60 $ + 10 % = 66 $, puis 500 $ ajoutés tels quels : 566 $.
  test("sa ligne dit son montant en dollars et qu'il est fixe, pas un pourcentage ni « du sous-total »", () => {
    renderTaxes([FEE])

    expect(screen.getByText("Frais de dossier")).toBeInTheDocument()
    expect(screen.getByText(`+ 500 $ · ${T.taxFixed}`)).toBeInTheDocument()
    expect(screen.queryByText(/%.*sous-total/)).not.toBeInTheDocument()
    expect(screen.queryByText(/500 %/)).not.toBeInTheDocument()
  })

  test("le montant de la ligne et le total l'ajoutent tel quel au sous-total", () => {
    renderTaxes([FEE])

    // Le montant de la ligne (à droite) : « + 500 $ ».
    expect(screen.getAllByText(/^\+ 500 \$$/)).toHaveLength(1)
    expect(screen.getByText(T.subtotal)).toBeInTheDocument()
    expect(screen.getByText("66 $")).toBeInTheDocument()
    expect(screen.getByText("566 $")).toBeInTheDocument()
  })

  test("une taxe en pourcentage garde son libellé « du sous-total », à côté d'une taxe fixe", () => {
    const [sales] = taxesOf(1)
    renderTaxes([FEE, sales])

    expect(screen.getByText(`+ 500 $ · ${T.taxFixed}`)).toBeInTheDocument()
    expect(screen.getByText(/\+ 5 % du sous-total/)).toBeInTheDocument()
    // 66 + 500 + 3 (5 % de 66, et non de 566) = 569.
    expect(screen.getByText("569 $")).toBeInTheDocument()
  })

  test("sans marge : une taxe fixe se calcule sur le prix du bien (« du prix du bien » pour un pourcentage)", () => {
    const [sales] = taxesOf(1)
    const margin = {
      name: "Location LS",
      value: 0,
      operator: "increase",
    } as const
    const taxes = [FEE, sales]
    render(
      <TransactionPriceBreakdown
        breakdown={priceBreakdown(60, margin, taxes)}
        margin={margin}
        taxes={taxes}
      />
    )

    expect(screen.getByText(`+ 500 $ · ${T.taxFixed}`)).toBeInTheDocument()
    expect(screen.getByText(/\+ 5 % du prix du bien/)).toBeInTheDocument()
    // 60 + 500 + 3 (5 % de 60) = 563.
    expect(screen.getByText("563 $")).toBeInTheDocument()
  })

  test("au-delà de trois taxes, le groupe porte la somme des pourcentages et des montants fixes", () => {
    renderTaxes([FEE, ...taxesOf(3)])

    // 500 + 3 × 3 = 509.
    expect(
      screen.getByRole("button", { name: T.taxesGroup(4) })
    ).toBeInTheDocument()
    expect(screen.getByText("+ 509 $")).toBeInTheDocument()
    expect(screen.getByText("575 $")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: T.taxesGroup(4) }))
    expect(screen.getByText(`+ 500 $ · ${T.taxFixed}`)).toBeInTheDocument()
    expect(screen.getAllByText(/\+ 5 % du sous-total/)).toHaveLength(3)
  })
})
