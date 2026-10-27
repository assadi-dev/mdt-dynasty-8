import {
  formatDollars,
  formatSignedDollars,
  formatSignedPercent,
} from "@/app/(private)/(entreprise)/charges/services/charges.utils"
import { OPERATOR_TONES } from "@/app/(private)/(entreprise)/charges/components/charge-tone"
import { SALE_LOCATION } from "@/constants/sale-location"
import type { Tax } from "@/features/taxes/dto/schema"
import {
  toAdjustmentFormula,
  type PriceAdjustmentOperator,
  type PriceBreakdown,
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
        <span className="text-[13px] font-medium text-lux-cream">{label}</span>
        {detail ? (
          <span className="text-[11.5px] text-lux-muted">{detail}</span>
        ) : null}
      </dt>
      <dd
        className={cn(
          "shrink-0 text-[13px] font-semibold text-lux-cream tabular-nums",
          amountClassName
        )}
      >
        {amount}
      </dd>
    </div>
  )
}

// Le prix détaillé du récapitulatif (maquette `IJQ5o`, « PRIX DÉTAILLÉ ») dans un cadre or pâle : le prix du
// bien, la marge (montant en vert pour une augmentation), le sous-total, une ligne par taxe cochée (en or),
// puis le total en 22/700 et la formule en monospace. Une ligne sans valeur ne s'affiche pas : une marge à 0 %
// ni le sous-total qui ne diffère pas du prix (sans marge ou sans taxe) n'ont de ligne. Un aperçu : le
// serveur recalcule le total à l'enregistrement.
export function SaleLocationPriceBreakdown({
  breakdown,
  baseDetail,
  margin,
  taxes,
}: {
  breakdown: PriceBreakdown
  // « Loyer · Eli House » : d'où vient le prix.
  baseDetail: string
  // La marge du type choisi (copiée telle quelle à l'enregistrement).
  margin: { name: string; value: number; operator: PriceAdjustmentOperator }
  // Les taxes cochées, dans l'ordre de `breakdown.taxAmounts`.
  taxes: readonly Pick<Tax, "id" | "name" | "value">[]
}) {
  const T = SALE_LOCATION.form.summary
  const hasMargin = breakdown.marginAmount !== 0
  const hasTaxes = taxes.length > 0
  // Le sous-total n'apporte rien sans marge (c'est le prix) ni sans taxe (c'est le total).
  const showSubtotal = hasMargin && hasTaxes
  const tone = OPERATOR_TONES[margin.operator]

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-lux-gold/25 bg-lux-gold/8 p-4">
      <dl className="flex flex-col gap-3">
        <Line
          label={T.basePrice}
          detail={baseDetail}
          amount={formatDollars(breakdown.base)}
        />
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
            className="border-t border-lux-cream/12 pt-3"
          />
        ) : null}
        {taxes.map((tax, index) => (
          <Line
            key={tax.id}
            label={tax.name}
            detail={`${formatSignedPercent(tax.value, "increase")} ${showSubtotal ? T.taxOfSubtotal : T.taxOfBase}`}
            amount={formatSignedDollars(
              breakdown.taxAmounts[index],
              "increase"
            )}
            amountClassName="text-lux-gold"
          />
        ))}
        <div className="flex items-baseline justify-between gap-4 border-t border-lux-cream/12 pt-3">
          <dt className="text-sm font-semibold text-lux-cream">{T.total}</dt>
          <dd className="text-[22px] leading-7 font-bold text-lux-gold tabular-nums">
            {formatDollars(breakdown.total)}
          </dd>
        </div>
      </dl>

      {hasMargin || hasTaxes ? (
        <div className="flex flex-col gap-0.5 font-mono text-[11.5px] text-lux-muted">
          <span className="sr-only">{T.formula}</span>
          {hasMargin ? (
            <span>
              {toAdjustmentFormula(
                breakdown.base,
                margin.value,
                margin.operator
              )}
            </span>
          ) : null}
          {hasTaxes ? (
            <span>
              {`${breakdown.subtotal} + ${breakdown.taxAmounts.join(" + ")} = ${breakdown.total}`}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
