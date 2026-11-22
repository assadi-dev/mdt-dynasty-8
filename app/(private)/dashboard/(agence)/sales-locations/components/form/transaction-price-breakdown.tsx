"use client"

import { ChevronDownIcon } from "lucide-react"
import { useState } from "react"

import {
  formatDollars,
  formatSignedDollars,
  formatSignedPercent,
  formatSignedTaxValue,
} from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/charges.utils"
import { OPERATOR_TONES } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/components/charge-tone"
import { TRANSACTION } from "@/constants/transaction"
import type { Tax } from "@/features/taxes/dto/schema"
import type {
  PriceAdjustmentOperator,
  PriceBreakdown,
} from "@/lib/price-adjustment"
import { cn } from "@/lib/utils"

// Une ligne du détail : le libellé (avec ce qui le précise dessous) et le montant à droite.
function Line({
  label,
  detail,
  amount,
  amountClassName,
  className,
}: {
  label: string
  detail?: React.ReactNode
  amount: string
  amountClassName?: string
  className?: string
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <dt className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[13px] font-medium text-foreground">{label}</span>
        {detail ? (
          <span className="text-[11.5px] text-muted-foreground">{detail}</span>
        ) : null}
      </dt>
      <dd
        className={cn(
          "shrink-0 text-[13px] font-semibold text-foreground tabular-nums",
          amountClassName
        )}
      >
        {amount}
      </dd>
    </div>
  )
}

// Au-delà de ce nombre de taxes, le détail ne les liste plus une à une : elles se regroupent sur une ligne
// « Taxes (4) » que l'on déplie. La fenêtre garde ainsi la même hauteur quel que soit leur nombre.
const TAXES_COLLAPSE_ABOVE = 3

// Le prix détaillé du récapitulatif (maquette `IJQ5o`, « PRIX DÉTAILLÉ ») dans un cadre or pâle : le prix du
// bien, la marge (montant en vert pour une augmentation), le sous-total, une ligne par taxe cochée (en or ;
// un pourcentage dit sur quoi il se calcule, une taxe fixe s'ajoute telle quelle),
// puis le total en 22/700 (le calcul n'est pas écrit). Une ligne sans valeur ne s'affiche pas : une marge à 0 %
// ni le sous-total qui ne diffère pas du prix (sans marge ou sans taxe) n'ont de ligne. Un aperçu : le
// serveur recalcule le total à l'enregistrement.
// Jusqu'à trois taxes, une ligne chacune ; au-delà, une ligne « Taxes (N) » qui porte leur somme et se déplie
// (fermée à l'ouverture) : le sous-total et le total restent toujours visibles.
export function TransactionPriceBreakdown({
  breakdown,
  margin,
  taxes,
}: {
  breakdown: PriceBreakdown
  // La marge du type choisi (copiée telle quelle à l'enregistrement).
  margin: { name: string; value: number; operator: PriceAdjustmentOperator }
  // Les taxes cochées, dans l'ordre de `breakdown.taxAmounts`.
  taxes: readonly Pick<Tax, "id" | "name" | "type" | "value">[]
}) {
  const T = TRANSACTION.form.summary
  const hasMargin = breakdown.marginAmount !== 0
  const hasTaxes = taxes.length > 0
  // Le sous-total n'apporte rien sans marge (c'est le prix) ni sans taxe (c'est le total).
  const showSubtotal = hasMargin && hasTaxes
  const tone = OPERATOR_TONES[margin.operator]
  const isGrouped = taxes.length > TAXES_COLLAPSE_ABOVE
  const [isTaxesOpen, setIsTaxesOpen] = useState(false)
  const taxesAmount = breakdown.taxAmounts.reduce(
    (sum, amount) => sum + amount,
    0
  )

  const taxLines = taxes.map((tax, index) => (
    <Line
      key={tax.id}
      label={tax.name}
      detail={
        tax.type === "fixed"
          ? `${formatSignedTaxValue(tax)} · ${T.taxFixed}`
          : `${formatSignedTaxValue(tax)} ${showSubtotal ? T.taxOfSubtotal : T.taxOfBase}`
      }
      amount={formatSignedDollars(breakdown.taxAmounts[index], "increase")}
      amountClassName="text-gold"
      // Dépliées, les taxes d'un groupe se retrouvent sous leur ligne, en retrait.
      className={
        isGrouped ? "ml-2 border-l border-primary/25 pl-3" : undefined
      }
    />
  ))

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-primary/25 bg-primary/8 p-4">
      <dl className="flex flex-col gap-3">
        <Line label={T.basePrice} amount={formatDollars(breakdown.base)} />
        {hasMargin ? (
          <Line
            label={T.margin}
            detail={`${margin.name} · ${formatSignedPercent(margin.value, margin.operator)}`}
            amount={formatSignedDollars(
              Math.abs(breakdown.marginAmount),
              margin.operator
            )}
            amountClassName={tone.text}
          />
        ) : null}
        {showSubtotal ? (
          <Line
            label={T.subtotal}
            amount={formatDollars(breakdown.subtotal)}
            className="border-t border-foreground/12 pt-3"
          />
        ) : null}
        {isGrouped ? (
          <div className="flex items-start justify-between gap-4">
            <dt>
              <button
                type="button"
                aria-expanded={isTaxesOpen}
                onClick={() => setIsTaxesOpen((open) => !open)}
                className="-ml-1 flex items-center gap-1.5 rounded-md px-1 py-0.5 text-[13px] font-medium text-foreground outline-none hover:text-gold focus-visible:shadow-lux-focus"
              >
                <ChevronDownIcon
                  aria-hidden="true"
                  className={cn(
                    "size-4 text-muted-foreground transition-transform duration-200",
                    isTaxesOpen && "rotate-180"
                  )}
                />
                {T.taxesGroup(taxes.length)}
              </button>
            </dt>
            <dd className="shrink-0 text-[13px] font-semibold text-gold tabular-nums">
              {formatSignedDollars(taxesAmount, "increase")}
            </dd>
          </div>
        ) : null}
        {isGrouped && !isTaxesOpen ? null : taxLines}
        <div className="flex items-baseline justify-between gap-4 border-t border-foreground/12 pt-3">
          <dt className="text-sm font-semibold text-foreground">{T.total}</dt>
          <dd className="text-[22px] leading-7 font-bold text-gold tabular-nums">
            {formatDollars(breakdown.total)}
          </dd>
        </div>
      </dl>
    </div>
  )
}
